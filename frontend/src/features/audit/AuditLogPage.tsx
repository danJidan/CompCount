import React, { useEffect, useState } from "react";
import { ScrollText } from "lucide-react";
import { listAuditLogs, type LocalAuditEvent } from "../../shared/localDb";

export const AuditLogPage: React.FC = () => {
  const [logs, setLogs] = useState<LocalAuditEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listAuditLogs()
      .then(setLogs)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Riwayat Aktivitas</h1>
        <p className="text-sm text-slate-500 mt-1">
          Catatan perubahan project, foto, dan finalisasi.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat log...</div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <ScrollText className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm text-slate-600">Belum ada aktivitas tercatat.</div>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5">Waktu</th>
                <th className="px-4 py-2.5">Aksi</th>
                <th className="px-4 py-2.5">Detail</th>
                <th className="px-4 py-2.5">Hasil</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(ev.timestamp).toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-800">
                    {ev.action}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{ev.details}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-800">
                      {ev.outcome}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
