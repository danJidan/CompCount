import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, History, RotateCcw } from "lucide-react";
import {
  finalizeCountingJob,
  getImageRecord,
  getJob,
  getJobAnnotations,
  getProject,
  listComponents,
  listJobRevisions,
  reopenCountingJob,
  type LocalCountingJob,
  type LocalRevision,
  type LocalStoredDot,
} from "../../shared/localDb";

export const ReviewPage: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const [job, setJob] = useState<LocalCountingJob | null>(null);
  const [projName, setProjName] = useState("");
  const [compName, setCompName] = useState("");
  const [fileName, setFileName] = useState("");
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [dots, setDots] = useState<LocalStoredDot[]>([]);
  const [revisions, setRevisions] = useState<LocalRevision[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState("");
  const [reopenReason, setReopenReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    setError(null);
    const j = await getJob(jobId);
    if (!j) {
      setError("Counting job tidak ditemukan.");
      setLoading(false);
      return;
    }
    const [proj, comps, img, savedDots, revs] = await Promise.all([
      getProject(j.project_id),
      listComponents(),
      getImageRecord(j.image_id),
      getJobAnnotations(j.id),
      listJobRevisions(j.id),
    ]);
    setJob(j);
    setProjName(proj?.name ?? "Project");
    setCompName(comps.find((c) => c.id === j.component_type_id)?.name ?? "Komponen");
    setFileName(img?.original_filename ?? "image");
    setDots(savedDots);
    setRevisions(revs);
    if (img) {
      setImgUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(img.blob);
      });
    }
    setLoading(false);
  }, [jobId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleFinalize = async () => {
    if (!jobId || !confirmed) return;
    setError(null);
    try {
      await finalizeCountingJob(jobId, note || "Finalisasi terverifikasi");
      setConfirmed(false);
      setNote("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memfinalisasi.");
    }
  };

  const handleReopen = async () => {
    if (!jobId) return;
    setError(null);
    try {
      await reopenCountingJob(jobId, reopenReason);
      setReopenReason("");
      navigate(`/jobs/${jobId}/annotate`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuka kembali job.");
    }
  };

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-8 text-sm text-slate-500">Memuat review...</div>;
  }

  const isFinal = job?.status === "FINALIZED";

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link
            to={job ? `/projects/${job.project_id}` : "/projects"}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke {projName}</span>
          </Link>
          <h1 className="text-2xl font-semibold text-slate-900">
            Review & Finalisasi — {compName}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">{fileName}</p>
        </div>
        <span
          className={`self-start px-3 py-1 rounded-full text-xs font-semibold ${
            isFinal
              ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
              : "bg-amber-100 text-amber-800 border border-amber-200"
          }`}
        >
          {isFinal ? `FINALIZED · Rev #${job?.latest_revision_no}` : job?.status}
        </span>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Visual Preview with Normalized Dot Overlay */}
        <div className="lg:col-span-2 bg-slate-900 rounded-xl overflow-hidden border border-slate-800 p-3 flex items-center justify-center">
          {imgUrl && (
            <div className="relative inline-block max-w-full">
              <img src={imgUrl} alt={fileName} className="max-h-[500px] w-auto rounded block" />
              {dots.map((d) => (
                <span
                  key={d.id}
                  style={{
                    left: `${d.x_normalized * 100}%`,
                    top: `${d.y_normalized * 100}%`,
                  }}
                  className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-emerald-400 border border-white pointer-events-none"
                />
              ))}
            </div>
          )}
        </div>

        {/* Summary & Action Card */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 text-center">
            <div className="text-xs uppercase tracking-wide text-slate-500">
              {isFinal ? "Hasil Final Terverifikasi" : "Total Dot Aktif"}
            </div>
            <div className="text-5xl font-bold text-slate-900 mt-2 tabular-nums">
              {isFinal ? job?.final_count : dots.length}
            </div>
            <div className="text-xs text-slate-500 mt-1">Metode: MANUAL (1 dot = 1 komponen)</div>
          </div>

          {!isFinal ? (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan verifikasi (opsional)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5 accent-emerald-600"
                />
                <span>
                  Saya telah memeriksa posisi dot dan mengonfirmasi jumlah akhir sudah benar.
                </span>
              </label>
              <button
                onClick={handleFinalize}
                disabled={!confirmed}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 text-sm font-medium disabled:opacity-40"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Konfirmasi Finalisasi</span>
              </button>
              <Link
                to={`/jobs/${jobId}/annotate`}
                className="block text-center text-xs text-slate-600 hover:text-slate-900 underline"
              >
                Kembali edit dot
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="text-xs font-semibold text-slate-800">Koreksi Pasca-Finalisasi (Revisi)</div>
              <input
                type="text"
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                placeholder="Alasan revisi (wajib, min 3 huruf)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                onClick={handleReopen}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 py-2 text-xs font-medium text-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reopen untuk Revisi</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Revision History */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <History className="w-4 h-4" />
          <span>Riwayat Revisi</span>
        </div>
        {revisions.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            Belum ada revisi finalized.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5">Revisi</th>
                <th className="px-4 py-2.5">Jumlah Sebelum</th>
                <th className="px-4 py-2.5">Jumlah Baru</th>
                <th className="px-4 py-2.5">Alasan</th>
                <th className="px-4 py-2.5">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {revisions.map((rev) => (
                <tr key={rev.id}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">Rev #{rev.revision_no}</td>
                  <td className="px-4 py-2.5 text-slate-600">{rev.previous_count ?? "—"}</td>
                  <td className="px-4 py-2.5 font-semibold text-emerald-700">{rev.new_count}</td>
                  <td className="px-4 py-2.5 text-slate-700">{rev.reason}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">
                    {new Date(rev.finalized_at).toLocaleString("id-ID")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};
