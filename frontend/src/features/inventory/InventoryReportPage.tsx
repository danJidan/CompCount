import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Printer, Search } from "lucide-react";
import {
  getInventorySnapshot,
  type InventoryDetailRow,
  type InventorySummaryRow,
} from "../../shared/localDb";

export const InventoryReportPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [totalFinal, setTotalFinal] = useState(0);
  const [finalJobs, setFinalJobs] = useState(0);
  const [draftJobs, setDraftJobs] = useState(0);
  const [byComponent, setByComponent] = useState<InventorySummaryRow[]>([]);
  const [byProject, setByProject] = useState<InventorySummaryRow[]>([]);
  const [details, setDetails] = useState<InventoryDetailRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "FINALIZED" | "DRAFT">("ALL");

  useEffect(() => {
    getInventorySnapshot()
      .then((snap) => {
        setTotalFinal(snap.total_finalized_components);
        setFinalJobs(snap.total_finalized_jobs);
        setDraftJobs(snap.total_draft_jobs);
        setByComponent(snap.by_component);
        setByProject(snap.by_project);
        setDetails(snap.details);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredDetails = useMemo(() => {
    const q = search.trim().toLowerCase();
    return details.filter((row) => {
      if (statusFilter === "FINALIZED" && row.status !== "FINALIZED") return false;
      if (statusFilter === "DRAFT" && row.status === "FINALIZED") return false;
      if (!q) return true;
      return (
        row.component_type_name.toLowerCase().includes(q) ||
        row.project_name.toLowerCase().includes(q) ||
        row.image_filename.toLowerCase().includes(q)
      );
    });
  }, [details, search, statusFilter]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Laporan</h1>
          <p className="text-sm text-slate-500 mt-1">
            Total dihitung dari foto yang sudah difinalisasi.
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="print:hidden inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak Halaman</span>
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs font-medium text-slate-500 uppercase">Total Komponen Final</div>
          <div className="text-3xl font-bold text-emerald-700 mt-2 tabular-nums">
            {loading ? "—" : totalFinal.toLocaleString("id-ID")}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs font-medium text-slate-500 uppercase">Foto Finalized</div>
          <div className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {loading ? "—" : finalJobs}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs font-medium text-slate-500 uppercase">Draft (Dikecualikan)</div>
          <div className="text-3xl font-bold text-amber-600 mt-2 tabular-nums">
            {loading ? "—" : draftJobs}
          </div>
        </div>
      </div>

      {/* Component & Project Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 font-semibold text-sm text-slate-900">
            Ringkasan per Jenis Komponen
          </div>
          {byComponent.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">Belum ada hasil finalized.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Komponen</th>
                  <th className="px-4 py-2.5">Foto</th>
                  <th className="px-4 py-2.5 text-right">Total Final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byComponent.map((row) => (
                  <tr key={row.key}>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-slate-900">{row.name}</div>
                      <div className="text-xs text-slate-500">{row.secondary}</div>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{row.finalized_jobs}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-emerald-700 tabular-nums">
                      {row.total_count.toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 font-semibold text-sm text-slate-900">
            Ringkasan per Project
          </div>
          {byProject.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">Belum ada hasil finalized.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Project</th>
                  <th className="px-4 py-2.5">Foto</th>
                  <th className="px-4 py-2.5 text-right">Total Final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byProject.map((row) => (
                  <tr key={row.key}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{row.name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{row.finalized_jobs}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-emerald-700 tabular-nums">
                      {row.total_count.toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* Image-Level Detail Table */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="font-semibold text-sm text-slate-900">Detail Penghitungan per Foto</h2>
          <div className="flex flex-wrap gap-2 print:hidden">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari komponen/project..."
                className="rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "ALL" | "FINALIZED" | "DRAFT")}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">Semua Status</option>
              <option value="FINALIZED">Finalized saja</option>
              <option value="DRAFT">Draft saja</option>
            </select>
          </div>
        </div>
        {filteredDetails.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">Tidak ada data yang cocok.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Project</th>
                  <th className="px-4 py-2.5">Komponen</th>
                  <th className="px-4 py-2.5">Foto</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Rev</th>
                  <th className="px-4 py-2.5 text-right">Jumlah</th>
                  <th className="px-4 py-2.5 text-right print:hidden">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDetails.map((d) => (
                  <tr key={d.job_id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-700">{d.project_name}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{d.component_type_name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{d.image_filename}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          d.status === "FINALIZED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {d.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {d.latest_revision_no > 0 ? `#${d.latest_revision_no}` : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                      {d.status === "FINALIZED" ? d.final_count : d.active_dot_count}
                    </td>
                    <td className="px-4 py-2.5 text-right print:hidden">
                      <Link
                        to={d.status === "FINALIZED" ? `/jobs/${d.job_id}/review` : `/jobs/${d.job_id}/annotate`}
                        className="text-xs font-medium text-slate-700 hover:text-slate-950 underline"
                      >
                        {d.status === "FINALIZED" ? "Review" : "Buka"}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
