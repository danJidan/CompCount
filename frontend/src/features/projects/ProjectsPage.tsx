import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Archive, FolderKanban, Plus, Search } from "lucide-react";
import {
  archiveProject,
  createProject,
  listAllJobs,
  listProjects,
  type LocalProject,
} from "../../shared/localDb";

export const ProjectsPage: React.FC = () => {
  const [projects, setProjects] = useState<Array<LocalProject & { image_count: number; finalized_count: number; total_dots: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [projs, jobs] = await Promise.all([listProjects(), listAllJobs()]);
    const filtered = search.trim()
      ? projs.filter(
          (p) =>
            p.name.toLowerCase().includes(search.trim().toLowerCase()) ||
            p.description.toLowerCase().includes(search.trim().toLowerCase())
        )
      : projs;

    setProjects(
      filtered.map((p) => {
        const pJobs = jobs.filter((j) => j.project_id === p.id);
        const fin = pJobs.filter((j) => j.status === "FINALIZED");
        return {
          ...p,
          image_count: pJobs.length,
          finalized_count: fin.length,
          total_dots: fin.reduce((acc, j) => acc + (j.final_count ?? 0), 0),
        };
      })
    );
    setLoading(false);
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createProject(name, description);
    setName("");
    setDescription("");
    setShowForm(false);
    await load();
  };

  const handleArchive = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm("Arsipkan project ini?")) return;
    await archiveProject(id);
    await load();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Projects</h1>
          <p className="text-sm text-slate-500">Data tersimpan langsung di browser ini (IndexedDB).</p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          <span>Project Baru</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Buat Project Baru</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Project *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mis. Stok Resistor Lab Desember"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deskripsi (opsional)</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Catatan batch atau lokasi"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-4 py-1.5 text-sm font-medium"
            >
              Simpan Project
            </button>
          </div>
        </form>
      )}

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari project..."
          className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
        />
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Memuat project...</div>
      ) : projects.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
          <FolderKanban className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-medium text-slate-700">Belum ada project</div>
          <p className="text-xs text-slate-500">Klik tombol "Project Baru" untuk mulai.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className="bg-white rounded-xl border border-slate-200 hover:border-slate-400 p-5 transition flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900 truncate">{project.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {project.description || "Tanpa deskripsi"}
                  </p>
                </div>
                <button
                  onClick={(e) => handleArchive(e, project.id)}
                  className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                  title="Arsipkan"
                >
                  <Archive className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600 pt-3 border-t border-slate-100">
                <span>{project.image_count} foto ({project.finalized_count} final)</span>
                <span className="font-semibold text-emerald-700">{project.total_dots} pcs final</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
