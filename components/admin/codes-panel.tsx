"use client";

import React, { useState } from "react";
import { ChevronDown, Loader2, RefreshCw, Plus, X, Download } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  enrollmentsService, ActivationCodeAdmin, ActivationCodeStatus,
} from "@/services/enrollments.service";
import { coursesService, CourseAdmin } from "@/services/courses.service";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const STATUS_META: Record<ActivationCodeStatus, { label: string; className: string }> = {
  available: { label: "Disponible", className: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  redeemed: { label: "Canjeado", className: "text-neutral-500 bg-neutral-100 border-neutral-200" },
  disabled: { label: "Deshabilitado", className: "text-red-600 bg-red-50 border-red-100" },
};

function useCoursesOptions() {
  const { data } = useQuery({
    queryKey: ["adminCoursesForSelect"],
    queryFn: () => coursesService.listCourses({ limit: 100 }),
  });
  return (data?.data || []) as CourseAdmin[];
}

function GenerateBatchForm({ onClose, onGenerated }: { onClose: () => void; onGenerated: () => void }) {
  const courses = useCoursesOptions();
  const [courseId, setCourseId] = useState("");
  const [durationMonths, setDurationMonths] = useState("1");
  const [quantity, setQuantity] = useState("10");
  const [redeemExpiresAt, setRedeemExpiresAt] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      enrollmentsService.generateActivationCodes({
        courseId,
        durationMonths: Number(durationMonths),
        quantity: Number(quantity),
        redeemExpiresAt: redeemExpiresAt ? new Date(redeemExpiresAt).toISOString() : undefined,
      }),
    onSuccess: onGenerated,
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
      setError(message || "No se pudo generar el lote");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-neutral-900">Generar lote de códigos</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setError(null); mutation.mutate(); }} className="space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Curso</span>
            <div className="relative">
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                required
                className="w-full appearance-none bg-neutral-50 border border-neutral-200 rounded-xl pl-4 pr-9 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
              >
                <option value="">Selecciona un curso...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300 pointer-events-none" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Duración (meses)</span>
              <input
                type="number" min={1} max={12} value={durationMonths}
                onChange={(e) => setDurationMonths(e.target.value)} required
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Cantidad</span>
              <input
                type="number" min={1} max={500} value={quantity}
                onChange={(e) => setQuantity(e.target.value)} required
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
              />
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Vencimiento del código (opcional)</span>
            <input
              type="date" value={redeemExpiresAt} onChange={(e) => setRedeemExpiresAt(e.target.value)}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
            />
            <p className="text-[11px] text-neutral-400">Fecha límite para canjear el código (no confundir con la duración del acceso).</p>
          </div>

          {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

          <button
            type="submit"
            disabled={mutation.isPending || !courseId}
            className="w-full bg-[#00d2ff] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-cyan-100 hover:scale-105 transition-all disabled:opacity-50"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Generar lote"}
          </button>
        </form>
      </div>
    </div>
  );
}

export function CodesPanel() {
  const courses = useCoursesOptions();
  const [courseId, setCourseId] = useState("");
  const [status, setStatus] = useState<ActivationCodeStatus | "">("");
  const [batchId, setBatchId] = useState("");
  const [page, setPage] = useState(1);
  const [showGenerate, setShowGenerate] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const limit = 50;
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["adminActivationCodes", courseId, status, batchId, page],
    queryFn: () =>
      enrollmentsService.listActivationCodes({
        courseId: courseId || undefined,
        status: status || undefined,
        batchId: batchId || undefined,
        page,
        limit,
      }),
    placeholderData: (prev) => prev,
  });

  const codes: ActivationCodeAdmin[] = data?.data || [];
  const total: number = data?.total ?? 0;

  const invalidateList = () => queryClient.invalidateQueries({ queryKey: ["adminActivationCodes"] });

  const disableMutation = useMutation({
    mutationFn: (codeId: string) => enrollmentsService.disableActivationCode(codeId),
    onSuccess: invalidateList,
  });

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await enrollmentsService.exportActivationCodes({
        courseId: courseId || undefined,
        status: status || undefined,
        batchId: batchId || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `codigos-activacion-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Curso</span>
            <div className="relative">
              <select
                value={courseId}
                onChange={(e) => { setCourseId(e.target.value); setPage(1); }}
                className="appearance-none bg-white border border-neutral-200 rounded-xl pl-4 pr-9 py-2.5 text-xs font-bold text-neutral-700 focus:outline-none focus:ring-2 focus:ring-cyan-100 min-w-[180px]"
              >
                <option value="">Todos</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Estado</span>
            <div className="relative">
              <select
                value={status}
                onChange={(e) => { setStatus(e.target.value as ActivationCodeStatus | ""); setPage(1); }}
                className="appearance-none bg-white border border-neutral-200 rounded-xl pl-4 pr-9 py-2.5 text-xs font-bold text-neutral-700 focus:outline-none focus:ring-2 focus:ring-cyan-100 min-w-[150px]"
              >
                <option value="">Todos</option>
                {Object.entries(STATUS_META).map(([slug, meta]) => (
                  <option key={slug} value={slug}>{meta.label}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Lote</span>
            <input
              value={batchId}
              onChange={(e) => { setBatchId(e.target.value); setPage(1); }}
              placeholder="id del lote..."
              className="bg-white border border-neutral-200 rounded-xl px-4 py-2.5 text-xs font-mono text-neutral-700 outline-none focus:ring-2 focus:ring-cyan-100 w-44"
            />
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            className="p-3 bg-neutral-100 text-neutral-500 rounded-xl hover:bg-neutral-200 transition-colors"
            title="Refrescar"
          >
            {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-2 bg-neutral-100 text-neutral-600 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-neutral-200 transition-colors disabled:opacity-50"
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            CSV
          </button>
        </div>

        <button
          onClick={() => setShowGenerate(true)}
          className="inline-flex items-center gap-2 bg-neutral-900 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs hover:scale-105 transition-all"
        >
          <Plus className="w-4 h-4" /> Generar lote
        </button>
      </div>

      <div className="flex-1 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-neutral-100">
              {["Código", "Curso", "Duración", "Estado", "Lote", "Vence canje", ""].map((head) => (
                <th key={head} className="p-4 text-left text-xs font-black text-neutral-400 uppercase tracking-widest">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="p-20 text-center"><Loader2 className="w-6 h-6 animate-spin text-neutral-300 mx-auto" /></td></tr>
            ) : codes.length === 0 ? (
              <tr><td colSpan={7} className="p-20 text-center text-neutral-300 font-medium italic">No hay códigos con estos filtros</td></tr>
            ) : (
              codes.map((code) => (
                <tr key={code.id} className="border-b border-neutral-50 hover:bg-neutral-50 transition-colors">
                  <td className="p-4 text-xs font-mono font-bold text-neutral-800">{code.code}</td>
                  <td className="p-4 text-xs font-bold text-neutral-700">{code.courseTitle}</td>
                  <td className="p-4 text-xs text-neutral-500">{code.durationMonths} mes{code.durationMonths !== 1 ? "es" : ""}</td>
                  <td className="p-4">
                    <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-full border", STATUS_META[code.status].className)}>
                      {STATUS_META[code.status].label}
                    </span>
                  </td>
                  <td className="p-4 text-[11px] font-mono text-neutral-400 truncate max-w-[120px]">{code.batchId || "—"}</td>
                  <td className="p-4 text-xs font-mono text-neutral-500 whitespace-nowrap">
                    {code.expiresAt ? new Date(code.expiresAt).toLocaleDateString("es-CO") : "—"}
                  </td>
                  <td className="p-4 text-right">
                    {code.status === "available" && (
                      <button
                        onClick={() => { if (confirm(`¿Deshabilitar el código ${code.code}?`)) disableMutation.mutate(code.id); }}
                        className="text-[10px] font-black uppercase tracking-widest text-red-500 hover:text-red-600"
                      >
                        Deshabilitar
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between pt-6 mt-4 border-t border-neutral-100">
        <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
          Página {page} · {total} código{total !== 1 ? "s" : ""}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-xl bg-neutral-100 text-neutral-600 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neutral-200 transition-colors"
          >
            Anterior
          </button>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page * limit >= total}
            className="px-4 py-2 rounded-xl bg-neutral-100 text-neutral-600 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neutral-200 transition-colors"
          >
            Siguiente
          </button>
        </div>
      </div>

      {showGenerate && (
        <GenerateBatchForm
          onClose={() => setShowGenerate(false)}
          onGenerated={() => { setShowGenerate(false); invalidateList(); }}
        />
      )}
    </div>
  );
}
