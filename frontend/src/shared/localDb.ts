export type JobStatus =
  | "PENDING"
  | "PROCESSING"
  | "REVIEW_REQUIRED"
  | "REVIEWING"
  | "FINALIZED"
  | "FAILED"
  | "CANCELLED";

export interface LocalProject {
  id: string;
  name: string;
  description: string;
  status: "ACTIVE" | "ARCHIVED";
  created_at: string;
  updated_at: string;
}

export interface LocalComponentType {
  id: string;
  code: string;
  name: string;
  category: string;
  unit_label: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LocalImageRecord {
  id: string;
  project_id: string;
  component_type_id: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  width_px: number;
  height_px: number;
  blob: Blob;
  deleted_at: string | null;
  created_at: string;
}

export interface LocalStoredDot {
  id: string;
  x_normalized: number;
  y_normalized: number;
  status: "ACTIVE" | "DELETED";
  source: "MANUAL";
  label: string | null;
  updated_at: string;
}

export interface LocalCountingJob {
  id: string;
  image_id: string;
  project_id: string;
  component_type_id: string;
  status: JobStatus;
  counting_method: "MANUAL";
  active_dot_count: number;
  final_count: number | null;
  latest_revision_no: number;
  version: number;
  finalized_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LocalRevision {
  id: string;
  counting_job_id: string;
  revision_no: number;
  previous_count: number | null;
  new_count: number;
  component_type_id: string;
  component_type_name: string;
  project_id: string;
  project_name: string;
  image_id: string;
  image_filename: string;
  reason: string;
  annotations_snapshot: LocalStoredDot[];
  finalized_at: string;
}

export interface LocalAuditEvent {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  outcome: "SUCCESS" | "REJECTED" | "ERROR";
  details: string;
  timestamp: string;
}

const DB_NAME = "electrocount_local_v1";
const DB_VERSION = 1;

const STORES = [
  "projects",
  "components",
  "images",
  "counting_jobs",
  "annotations",
  "revisions",
  "audit_logs",
] as const;

type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, {
            keyPath: name === "annotations" ? "counting_job_id" : "id",
          });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Gagal membuka penyimpanan browser (IndexedDB)."));
  });
  return dbPromise;
}

async function getAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function getByKey<T>(storeName: StoreName, key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function putRecord<T>(storeName: StoreName, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function appendAudit(
  action: string,
  entity_type: string,
  entity_id: string,
  details: string,
  outcome: "SUCCESS" | "REJECTED" | "ERROR" = "SUCCESS"
): Promise<void> {
  const event: LocalAuditEvent = {
    id: crypto.randomUUID(),
    action,
    entity_type,
    entity_id,
    outcome,
    details,
    timestamp: new Date().toISOString(),
  };
  await putRecord("audit_logs", event);
}

// ---------- Projects ----------
export async function listProjects(): Promise<LocalProject[]> {
  const rows = await getAll<LocalProject>("projects");
  return rows
    .filter((p) => p.status === "ACTIVE")
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function getProject(id: string): Promise<LocalProject | undefined> {
  return getByKey<LocalProject>("projects", id);
}

export async function createProject(name: string, description: string): Promise<LocalProject> {
  const now = new Date().toISOString();
  const project: LocalProject = {
    id: crypto.randomUUID(),
    name: name.trim(),
    description: description.trim(),
    status: "ACTIVE",
    created_at: now,
    updated_at: now,
  };
  await putRecord("projects", project);
  await appendAudit("PROJECT_CREATE", "project", project.id, `Membuat project "${project.name}"`);
  return project;
}

export async function archiveProject(id: string): Promise<void> {
  const proj = await getProject(id);
  if (!proj) return;
  proj.status = "ARCHIVED";
  proj.updated_at = new Date().toISOString();
  await putRecord("projects", proj);
  await appendAudit("PROJECT_ARCHIVE", "project", id, `Mengarsipkan project "${proj.name}"`);
}

// ---------- Component Types ----------
export async function listComponents(): Promise<LocalComponentType[]> {
  const rows = await getAll<LocalComponentType>("components");
  return rows.filter((c) => c.is_active).sort((a, b) => a.name.localeCompare(b.name));
}

export async function createComponent(input: {
  name: string;
  category: string;
  code: string;
  unit_label: string;
}): Promise<LocalComponentType> {
  const existing = await listComponents();
  if (existing.some((c) => c.name.toLowerCase() === input.name.trim().toLowerCase())) {
    throw new Error("Jenis komponen dengan nama tersebut sudah ada.");
  }
  const now = new Date().toISOString();
  const comp: LocalComponentType = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    category: input.category.trim(),
    code: input.code.trim(),
    unit_label: input.unit_label.trim() || "pcs",
    is_active: true,
    created_at: now,
    updated_at: now,
  };
  await putRecord("components", comp);
  await appendAudit("COMPONENT_CREATE", "component", comp.id, `Menambah komponen "${comp.name}"`);
  return comp;
}

export async function archiveComponent(id: string): Promise<void> {
  const comp = await getByKey<LocalComponentType>("components", id);
  if (!comp) return;
  comp.is_active = false;
  comp.updated_at = new Date().toISOString();
  await putRecord("components", comp);
  await appendAudit("COMPONENT_ARCHIVE", "component", id, `Mengarsipkan komponen "${comp.name}"`);
}

// ---------- Images & Counting Jobs ----------
export async function listProjectImages(projectId: string): Promise<LocalImageRecord[]> {
  const rows = await getAll<LocalImageRecord>("images");
  return rows
    .filter((img) => img.project_id === projectId && !img.deleted_at)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getImageRecord(imageId: string): Promise<LocalImageRecord | undefined> {
  return getByKey<LocalImageRecord>("images", imageId);
}

export async function uploadLocalImage(
  projectId: string,
  componentTypeId: string,
  file: File
): Promise<{ image: LocalImageRecord; job: LocalCountingJob }> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Hanya format JPG, PNG, atau WebP yang didukung.");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Ukuran file melebihi batas 15 MB.");
  }

  const url = URL.createObjectURL(file);
  const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("File gambar rusak atau tidak dapat dibaca."));
    };
    img.src = url;
  });

  const now = new Date().toISOString();
  const image: LocalImageRecord = {
    id: crypto.randomUUID(),
    project_id: projectId,
    component_type_id: componentTypeId,
    original_filename: file.name,
    mime_type: file.type,
    file_size_bytes: file.size,
    width_px: dims.w,
    height_px: dims.h,
    blob: file,
    deleted_at: null,
    created_at: now,
  };

  const job: LocalCountingJob = {
    id: crypto.randomUUID(),
    image_id: image.id,
    project_id: projectId,
    component_type_id: componentTypeId,
    status: "PENDING",
    counting_method: "MANUAL",
    active_dot_count: 0,
    final_count: null,
    latest_revision_no: 0,
    version: 1,
    finalized_at: null,
    created_at: now,
    updated_at: now,
  };

  await putRecord("images", image);
  await putRecord("counting_jobs", job);
  await putRecord("annotations", { counting_job_id: job.id, dots: [] });
  await appendAudit("IMAGE_UPLOAD", "image", image.id, `Upload "${image.original_filename}" (${dims.w}×${dims.h})`);
  return { image, job };
}

export async function softDeleteImage(imageId: string): Promise<void> {
  const img = await getImageRecord(imageId);
  if (!img) return;
  const jobs = await getAll<LocalCountingJob>("counting_jobs");
  const job = jobs.find((j) => j.image_id === imageId);
  if (job && job.status === "FINALIZED") {
    throw new Error("Foto yang sudah FINALIZED tidak dapat dihapus.");
  }
  img.deleted_at = new Date().toISOString();
  await putRecord("images", img);
  await appendAudit("IMAGE_DELETE", "image", imageId, `Hapus foto "${img.original_filename}"`);
}

export async function listAllJobs(): Promise<LocalCountingJob[]> {
  return getAll<LocalCountingJob>("counting_jobs");
}

export async function getJob(jobId: string): Promise<LocalCountingJob | undefined> {
  return getByKey<LocalCountingJob>("counting_jobs", jobId);
}

export async function getJobAnnotations(jobId: string): Promise<LocalStoredDot[]> {
  const rec = await getByKey<{ counting_job_id: string; dots: LocalStoredDot[] }>("annotations", jobId);
  return (rec?.dots ?? []).filter((d) => d.status === "ACTIVE");
}

export async function saveJobAnnotations(
  jobId: string,
  activeDots: Array<{ id: string; x_normalized: number; y_normalized: number; label: string | null }>
): Promise<LocalCountingJob> {
  const job = await getJob(jobId);
  if (!job) throw new Error("Counting job tidak ditemukan.");
  if (job.status === "FINALIZED") {
    throw new Error("Job sudah FINALIZED. Gunakan Reopen/Revisi untuk mengubah.");
  }

  const now = new Date().toISOString();
  const normalizedDots: LocalStoredDot[] = activeDots.map((d) => ({
    id: d.id,
    x_normalized: Math.min(1, Math.max(0, d.x_normalized)),
    y_normalized: Math.min(1, Math.max(0, d.y_normalized)),
    status: "ACTIVE",
    source: "MANUAL",
    label: d.label,
    updated_at: now,
  }));

  await putRecord("annotations", { counting_job_id: jobId, dots: normalizedDots });
  job.active_dot_count = normalizedDots.length;
  job.version += 1;
  if (job.status === "PENDING" && normalizedDots.length > 0) {
    job.status = "PROCESSING";
  }
  job.updated_at = now;
  await putRecord("counting_jobs", job);
  return job;
}

// ---------- Verification, Finalization & Revisions ----------
export async function finalizeCountingJob(
  jobId: string,
  reason = "Finalisasi awal"
): Promise<{ job: LocalCountingJob; revision: LocalRevision }> {
  const job = await getJob(jobId);
  if (!job) throw new Error("Counting job tidak ditemukan.");
  if (job.status === "FINALIZED") {
    throw new Error("Job ini sudah berstatus FINALIZED.");
  }

  const dots = await getJobAnnotations(jobId);
  const authoritativeCount = dots.filter((d) => d.status === "ACTIVE").length;
  const proj = await getProject(job.project_id);
  const comp = await getByKey<LocalComponentType>("components", job.component_type_id);
  const img = await getImageRecord(job.image_id);

  const now = new Date().toISOString();
  const nextRevNo = job.latest_revision_no + 1;
  const revision: LocalRevision = {
    id: crypto.randomUUID(),
    counting_job_id: job.id,
    revision_no: nextRevNo,
    previous_count: job.final_count,
    new_count: authoritativeCount,
    component_type_id: job.component_type_id,
    component_type_name: comp?.name ?? "Komponen",
    project_id: job.project_id,
    project_name: proj?.name ?? "Project",
    image_id: job.image_id,
    image_filename: img?.original_filename ?? "image",
    reason: reason.trim() || `Revisi #${nextRevNo}`,
    annotations_snapshot: dots,
    finalized_at: now,
  };

  // Safe write sequence: write immutable revision first, then update job status
  await putRecord("revisions", revision);

  job.status = "FINALIZED";
  job.active_dot_count = authoritativeCount;
  job.final_count = authoritativeCount;
  job.latest_revision_no = nextRevNo;
  job.version += 1;
  job.finalized_at = now;
  job.updated_at = now;
  await putRecord("counting_jobs", job);

  await appendAudit(
    "FINALIZE",
    "counting_job",
    job.id,
    `Finalisasi Rev #${nextRevNo}: ${authoritativeCount} pcs (${comp?.name ?? "-"})`
  );
  return { job, revision };
}

export async function reopenCountingJob(jobId: string, reason: string): Promise<LocalCountingJob> {
  if (!reason || reason.trim().length < 3) {
    throw new Error("Alasan revisi wajib diisi (minimal 3 karakter).");
  }
  const job = await getJob(jobId);
  if (!job) throw new Error("Counting job tidak ditemukan.");
  if (job.status !== "FINALIZED") {
    throw new Error("Hanya job FINALIZED yang dapat dibuka kembali.");
  }

  job.status = "REVIEWING";
  job.version += 1;
  job.updated_at = new Date().toISOString();
  await putRecord("counting_jobs", job);

  await appendAudit(
    "REOPEN",
    "counting_job",
    job.id,
    `Reopen untuk revisi: ${reason.trim()}`
  );
  return job;
}

export async function listJobRevisions(jobId: string): Promise<LocalRevision[]> {
  const all = await getAll<LocalRevision>("revisions");
  return all
    .filter((r) => r.counting_job_id === jobId)
    .sort((a, b) => b.revision_no - a.revision_no);
}

export async function listAuditLogs(): Promise<LocalAuditEvent[]> {
  const all = await getAll<LocalAuditEvent>("audit_logs");
  return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

// ---------- Derived Inventory (ONLY latest FINALIZED counts) ----------
export interface InventorySummaryRow {
  key: string;
  name: string;
  secondary: string;
  finalized_jobs: number;
  total_count: number;
}

export interface InventoryDetailRow {
  job_id: string;
  project_id: string;
  project_name: string;
  component_type_id: string;
  component_type_name: string;
  image_filename: string;
  status: JobStatus;
  latest_revision_no: number;
  active_dot_count: number;
  final_count: number | null;
  finalized_at: string | null;
}

export async function getInventorySnapshot(): Promise<{
  total_finalized_components: number;
  total_finalized_jobs: number;
  total_draft_jobs: number;
  by_component: InventorySummaryRow[];
  by_project: InventorySummaryRow[];
  details: InventoryDetailRow[];
}> {
  const [projects, components, images, jobs] = await Promise.all([
    getAll<LocalProject>("projects"),
    getAll<LocalComponentType>("components"),
    getAll<LocalImageRecord>("images"),
    getAll<LocalCountingJob>("counting_jobs"),
  ]);

  const projMap = new Map(projects.map((p) => [p.id, p]));
  const compMap = new Map(components.map((c) => [c.id, c]));
  const imgMap = new Map(images.filter((i) => !i.deleted_at).map((i) => [i.id, i]));

  const validJobs = jobs.filter((j) => imgMap.has(j.image_id));
  const finalizedJobs = validJobs.filter(
    (j) => j.status === "FINALIZED" && typeof j.final_count === "number"
  );
  const draftJobs = validJobs.filter(
    (j) => j.status !== "FINALIZED" && j.status !== "FAILED" && j.status !== "CANCELLED"
  );

  const byComp = new Map<string, InventorySummaryRow>();
  const byProj = new Map<string, InventorySummaryRow>();
  let totalFinal = 0;

  for (const job of finalizedJobs) {
    const qty = job.final_count ?? 0;
    totalFinal += qty;

    const comp = compMap.get(job.component_type_id);
    const compKey = job.component_type_id;
    const prevComp = byComp.get(compKey) ?? {
      key: compKey,
      name: comp?.name ?? "Komponen",
      secondary: comp?.category || comp?.unit_label || "pcs",
      finalized_jobs: 0,
      total_count: 0,
    };
    prevComp.finalized_jobs += 1;
    prevComp.total_count += qty;
    byComp.set(compKey, prevComp);

    const proj = projMap.get(job.project_id);
    const projKey = job.project_id;
    const prevProj = byProj.get(projKey) ?? {
      key: projKey,
      name: proj?.name ?? "Project",
      secondary: proj?.status ?? "ACTIVE",
      finalized_jobs: 0,
      total_count: 0,
    };
    prevProj.finalized_jobs += 1;
    prevProj.total_count += qty;
    byProj.set(projKey, prevProj);
  }

  const details: InventoryDetailRow[] = validJobs
    .map((j) => ({
      job_id: j.id,
      project_id: j.project_id,
      project_name: projMap.get(j.project_id)?.name ?? "Project",
      component_type_id: j.component_type_id,
      component_type_name: compMap.get(j.component_type_id)?.name ?? "Komponen",
      image_filename: imgMap.get(j.image_id)?.original_filename ?? "image",
      status: j.status,
      latest_revision_no: j.latest_revision_no,
      active_dot_count: j.active_dot_count,
      final_count: j.final_count,
      finalized_at: j.finalized_at,
    }))
    .sort((a, b) => (b.finalized_at ?? "").localeCompare(a.finalized_at ?? ""));

  return {
    total_finalized_components: totalFinal,
    total_finalized_jobs: finalizedJobs.length,
    total_draft_jobs: draftJobs.length,
    by_component: Array.from(byComp.values()).sort((a, b) => b.total_count - a.total_count),
    by_project: Array.from(byProj.values()).sort((a, b) => b.total_count - a.total_count),
    details,
  };
}
