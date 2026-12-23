import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Crosshair, Trash2, Upload } from "lucide-react";
import {
  getProject,
  listAllJobs,
  listComponents,
  listProjectImages,
  softDeleteImage,
  uploadLocalImage,
  type LocalComponentType,
  type LocalCountingJob,
  type LocalImageRecord,
  type LocalProject,
} from "../../shared/localDb";

interface ImageCardRow {
  img: LocalImageRecord;
  url: string;
  compName: string;
  job: LocalCountingJob | undefined;
}

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<LocalProject | null>(null);
  const [rows, setRows] = useState<ImageCardRow[]>([]);
  const [components, setComponents] = useState<LocalComponentType[]>([]);
  const [selectedCompId, setSelectedCompId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    const [proj, imgs, comps, jobs] = await Promise.all([
      getProject(projectId),
      listProjectImages(projectId),
      listComponents(),
      listAllJobs(),
    ]);
    setProject(proj ?? null);
    setComponents(comps);
    if (!selectedCompId && comps.length > 0) setSelectedCompId(comps[0].id);

    const compMap = new Map(comps.map((c) => [c.id, c.name]));
    const jobMap = new Map(jobs.map((j) => [j.image_id, j]));
    setRows((prev) => {
      prev.forEach((r) => URL.revokeObjectURL(r.url));
      return imgs.map((img) => ({
        img,
        url: URL.createObjectURL(img.blob),
        compName: compMap.get(img.component_type_id) ?? "Komponen",
        job: jobMap.get(img.id),
      }));
    });
    setLoading(false);
  }, [projectId, selectedCompId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !file || !selectedCompId) return;
    setUploading(true);
    setError(null);
    try {
      await uploadLocalImage(projectId, selectedCompId, file);
      setFile(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan foto di browser.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (imageId: string) => {
    if (!window.confirm("Hapus foto ini dari project?")) return;
    setError(null);
    try {
      await softDeleteImage(imageId);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus foto.");
    }
  };

  const totalFinal = rows.reduce(
    (sum, r) => sum + (r.job?.status === "FINALIZED" ? r.job.final_count ?? 0 : 0),
    0
  );

  if (loading && !project) {
    return <div className="max-w-6xl mx-auto px-4 py-8 text-sm text-slate-500">Memuat project...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link to="/projects" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Projects</span>
          </Link>
          <h1 className="text-2xl font-semibold text-slate-900">{project?.name ?? "Project"}</h1>
          <p className="text-sm text-slate-500 mt-1">{project?.description || "Tanpa deskripsi"}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-2xl font-semibold text-emerald-700">{totalFinal}</div>
          <div className="text-xs text-slate-500">total pcs finalized</div>
        </div>
      </div>

      <form onSubmit={handleUpload} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Upload className="w-4 h-4" />
          <span>Tambah Foto Komponen (JPG / PNG / WebP)</span>
        </div>

        {components.length === 0 ? (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
            Belum ada jenis komponen. Tambahkan dulu di menu{" "}
            <Link to="/components" className="font-semibold underline">
              Komponen
            </Link>
            .
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Jenis Komponen *</label>
              <select
                required
                value={selectedCompId}
                onChange={(e) => setSelectedCompId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {components.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">File Foto (maks 15 MB)</label>
              <input
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-800 file:font-medium hover:file:bg-slate-200"
              />
            </div>
            <button
              type="submit"
              disabled={uploading || !file}
              className="w-full rounded-lg bg-slate-900 hover:bg-slate-800 text-white py-2 text-sm font-medium disabled:opacity-50"
            >
              {uploading ? "Menyimpan..." : "Simpan & Mulai"}
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
      </form>

      {rows.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Belum ada foto di project ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map(({ img, url, compName, job }) => {
            const isFinal = job?.status === "FINALIZED";
            return (
              <div key={img.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                  <img src={url} alt={img.original_filename} className="w-full h-full object-cover" />
                  <span
                    className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      isFinal
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-900/75 text-white"
                    }`}
                  >
                    {isFinal ? `FINALIZED (Rev #${job.latest_revision_no})` : job?.status ?? "PENDING"}
                  </span>
                </div>
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 truncate">{compName}</div>
                    <div className="text-xs text-slate-500 truncate">{img.original_filename}</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {img.width_px}×{img.height_px} px
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div>
                      <span className="text-base font-semibold text-slate-900">
                        {isFinal ? job?.final_count : job?.active_dot_count ?? 0}
                      </span>
                      <span className="text-xs text-slate-500 ml-1">{isFinal ? "final" : "dot"}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {!isFinal && (
                        <button
                          onClick={() => handleDelete(img.id)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50"
                          title="Hapus foto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      {job && (
                        <Link
                          to={isFinal ? `/jobs/${job.id}/review` : `/jobs/${job.id}/annotate`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 text-xs font-medium"
                        >
                          {isFinal ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Crosshair className="w-3.5 h-3.5" />}
                          <span>{isFinal ? "Review" : "Hitung Dot"}</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
