import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ClipboardList, Crosshair, FolderPlus, Image as ImageIcon, Zap } from "lucide-react";
import { getInventorySnapshot, listProjects, type InventoryDetailRow } from "../../shared/localDb";

export const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState({
    projects: 0,
    images: 0,
    finalized: 0,
    totalFinalComponents: 0,
  });
  const [recent, setRecent] = useState<InventoryDetailRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([listProjects(), getInventorySnapshot()])
      .then(([projects, inv]) => {
        if (!active) return;
        setStats({
          projects: projects.length,
          images: inv.details.length,
          finalized: inv.total_finalized_jobs,
          totalFinalComponents: inv.total_finalized_components,
        });
        setRecent(inv.details.slice(0, 8));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Ringkasan</h1>
          <p className="text-sm text-slate-500 mt-1">
            Tandai satu titik per komponen pada foto untuk mendapatkan total hitungan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/quick"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 text-sm font-medium transition"
          >
            <Zap className="w-4 h-4" />
            <span>Hitung Cepat</span>
          </Link>
          <Link
            to="/projects"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-sm font-medium transition"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Projects</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Projects Aktif", value: stats.projects },
          { label: "Foto Tersimpan", value: stats.images },
          { label: "Sudah Finalized", value: stats.finalized },
          { label: "Total Komponen Final", value: stats.totalFinalComponents },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              {card.label}
            </div>
            <div className="text-3xl font-semibold text-slate-900 mt-2">
              {loading ? "—" : card.value.toLocaleString("id-ID")}
            </div>
          </div>
        ))}
      </div>

      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Aktivitas Penghitungan Terbaru</h2>
          <Link
            to="/inventory"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Lihat Laporan Web</span>
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat data browser...</div>
        ) : recent.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-medium text-slate-700">Belum ada foto penghitungan</div>
            <p className="text-xs text-slate-500">
              Gunakan <strong>Hitung Cepat</strong> untuk hitung sementara, atau buat <strong>Project</strong> untuk menyimpan hasil & laporan di browser ini.
            </p>
            <Link
              to="/quick"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline"
            >
              <span>Mulai Hitung Cepat</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((item) => (
              <div
                key={item.job_id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {item.component_type_name} — {item.image_filename}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {item.project_name} · Status:{" "}
                    <span className={item.status === "FINALIZED" ? "text-emerald-700 font-medium" : ""}>
                      {item.status}
                    </span>
                    {item.latest_revision_no > 0 ? ` · Rev #${item.latest_revision_no}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-sm font-semibold text-slate-900">
                      {item.status === "FINALIZED" ? item.final_count : item.active_dot_count}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {item.status === "FINALIZED" ? "final" : "draft"}
                    </div>
                  </div>
                  <Link
                    to={item.status === "FINALIZED" ? `/jobs/${item.job_id}/review` : `/jobs/${item.job_id}/annotate`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-800"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span>{item.status === "FINALIZED" ? "Review" : "Hitung"}</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
