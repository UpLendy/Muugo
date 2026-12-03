"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  GraduationCap, Send, Ticket, Copy, Check, X, Loader2, AlertTriangle, Ban,
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  courseQuotaService, MyQuota, MyDelivery, MyActivation, GenerateSellerCodeResult,
} from "@/services/course-quota.service";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const DELIVERY_STATUS_META: Record<string, { label: string; className: string }> = {
  available: { label: "Disponible", className: "text-cyan-600 bg-cyan-50 border-cyan-100" },
  redeemed:  { label: "Canjeado",   className: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  disabled:  { label: "Anulado",    className: "text-neutral-500 bg-neutral-100 border-neutral-200" },
  active:    { label: "Activo",     className: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  expired:   { label: "Vencido",    className: "text-neutral-500 bg-neutral-100 border-neutral-200" },
  revoked:   { label: "Retirado",   className: "text-red-600 bg-red-50 border-red-100" },
};

function AssignToClientForm({ quota, onClose, onDone }: { quota: MyQuota; onClose: () => void; onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [durationMonths, setDurationMonths] = useState(String(Math.min(1, quota.maxDurationMonths)));
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => courseQuotaService.assignCourseToClient({
      courseId: quota.courseId,
      email: email.trim() || undefined,
      phoneNumber: phoneNumber.trim() || undefined,
      firstName: firstName.trim() || undefined,
      lastName: lastName.trim() || undefined,
      durationMonths: Number(durationMonths),
    }),
    onSuccess: onDone,
    onError: (err: unknown) => {
      const response = (err as { response?: { data?: { error?: { code?: string; message?: string } } } })?.response;
      setError(response?.data?.error?.message || "No se pudo entregar el curso");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-neutral-100">
          <div>
            <h3 className="text-lg font-black text-neutral-900">Entregar a un cliente</h3>
            <p className="text-xs text-neutral-400 mt-0.5">{quota.courseTitle} · {quota.remainingSeats} cupo{quota.remainingSeats !== 1 ? "s" : ""} disponible{quota.remainingSeats !== 1 ? "s" : ""}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setError(null); mutation.mutate(); }} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Correo</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Teléfono</span>
              <input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
            </div>
          </div>
          <p className="text-[11px] text-neutral-400">Correo o teléfono (al menos uno). Si el cliente no existe, se crea con estos datos.</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Nombre (si es nuevo)</span>
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Apellido (si es nuevo)</span>
              <input value={lastName} onChange={(e) => setLastName(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Duración (meses)</span>
            <input type="number" min={1} max={quota.maxDurationMonths} value={durationMonths}
              onChange={(e) => setDurationMonths(e.target.value)} required
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-2xl p-3">
              <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-red-700 font-medium">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={mutation.isPending || (!email.trim() && !phoneNumber.trim())}
            className="w-full bg-[#eb0028] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-red-100 hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Entregar curso"}
          </button>
        </form>
      </div>
    </div>
  );
}

function GenerateCodeForm({ quota, onClose, onGenerated }: { quota: MyQuota; onClose: () => void; onGenerated: (result: GenerateSellerCodeResult) => void }) {
  const [durationMonths, setDurationMonths] = useState(String(Math.min(1, quota.maxDurationMonths)));
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => courseQuotaService.generateSellerActivationCode({
      courseId: quota.courseId,
      durationMonths: Number(durationMonths),
    }),
    onSuccess: (res) => onGenerated(res.data),
    onError: (err: unknown) => {
      const response = (err as { response?: { data?: { error?: { code?: string; message?: string } } } })?.response;
      setError(response?.data?.error?.message || "No se pudo generar el código");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-neutral-900">Generar código</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-neutral-400">{quota.courseTitle} · {quota.remainingSeats} cupo{quota.remainingSeats !== 1 ? "s" : ""} disponible{quota.remainingSeats !== 1 ? "s" : ""}</p>
        <form onSubmit={(e) => { e.preventDefault(); setError(null); mutation.mutate(); }} className="space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Duración (meses)</span>
            <input type="number" min={1} max={quota.maxDurationMonths} value={durationMonths}
              onChange={(e) => setDurationMonths(e.target.value)} required
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-2xl p-3">
              <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-red-700 font-medium">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full bg-[#eb0028] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-red-100 hover:scale-105 transition-all disabled:opacity-50"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Generar"}
          </button>
        </form>
      </div>
    </div>
  );
}

function GeneratedCodeModal({ courseTitle, result, onClose }: { courseTitle: string; result: GenerateSellerCodeResult; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const message = `¡Hola! Te comparto tu código de activación para el curso "${courseTitle}" en Muugo: ${result.code}. Ingresa a la plataforma y canjéalo para empezar a estudiar.`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl p-6 space-y-5 text-center">
        <div className="flex items-center justify-end">
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <Ticket className="w-10 h-10 text-teal-500 mx-auto" />
        <div>
          <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Código generado</p>
          <p className="text-2xl font-black text-teal-700 tracking-widest my-2 break-all">{result.code}</p>
          <p className="text-xs text-neutral-400">{courseTitle} · {result.durationMonths} mes{result.durationMonths !== 1 ? "es" : ""}</p>
        </div>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => { navigator.clipboard.writeText(result.code); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
            className="inline-flex items-center justify-center gap-2 text-xs font-bold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 transition-colors rounded-full px-4 py-3"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copiado" : "Copiar código"}
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest text-white bg-emerald-500 hover:bg-emerald-600 transition-colors rounded-full px-4 py-3"
          >
            <Send className="w-4 h-4" /> Compartir por WhatsApp
          </a>
        </div>
        <p className="text-[11px] text-neutral-400">Quedó {result.quotaRemaining} cupo{result.quotaRemaining !== 1 ? "s" : ""} disponible{result.quotaRemaining !== 1 ? "s" : ""} para este curso.</p>
      </div>
    </div>
  );
}

function CancelCodeConfirm({ delivery, onClose, onDone }: { delivery: MyDelivery; onClose: () => void; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => courseQuotaService.cancelSellerActivationCode(delivery.id),
    onSuccess: onDone,
    onError: (err: unknown) => {
      const response = (err as { response?: { data?: { error?: { code?: string; message?: string } } } })?.response;
      setError(response?.data?.error?.message || "No se pudo anular el código");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center flex-shrink-0">
            <Ban className="w-5 h-5 text-amber-500" />
          </div>
          <h3 className="text-lg font-black text-neutral-900">¿Anular este código?</h3>
        </div>
        <p className="text-xs text-neutral-500">
          El código <span className="font-mono font-bold">{delivery.code}</span> del curso <strong>{delivery.courseTitle}</strong> dejará de poder canjearse
          y el cupo se devolverá a tu disponibilidad. Esta acción no se puede deshacer.
        </p>

        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-2xl p-3">
            <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-red-700 font-medium">{error}</p>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={() => { setError(null); mutation.mutate(); }}
            disabled={mutation.isPending}
            className="flex-1 bg-amber-500 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-amber-100 hover:scale-105 transition-all disabled:opacity-50"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Sí, anular"}
          </button>
          <button
            onClick={onClose}
            disabled={mutation.isPending}
            className="text-xs font-bold text-neutral-400 uppercase tracking-widest px-4 py-3 hover:text-neutral-600 disabled:opacity-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

function QuotaCard({ quota, onAssign, onGenerate }: { quota: MyQuota; onAssign: () => void; onGenerate: () => void }) {
  const noSeats = quota.remainingSeats <= 0;
  return (
    <div className="border border-neutral-100 rounded-2xl p-5 flex flex-col gap-4">
      <div>
        <h3 className="font-black text-neutral-800 leading-tight">{quota.courseTitle}</h3>
        <p className="text-xs text-neutral-400 mt-1">
          {quota.remainingSeats} de {quota.totalSeats} cupo{quota.totalSeats !== 1 ? "s" : ""} disponible{quota.remainingSeats !== 1 ? "s" : ""}
          {" · "}hasta {quota.maxDurationMonths} mes{quota.maxDurationMonths !== 1 ? "es" : ""}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={onAssign}
          disabled={noSeats}
          className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest px-4 py-2.5 rounded-full bg-neutral-900 text-white hover:scale-105 transition-all disabled:opacity-40 disabled:hover:scale-100"
        >
          <Send className="w-3.5 h-3.5" /> Entregar a un cliente
        </button>
        <button
          onClick={onGenerate}
          disabled={noSeats}
          className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest px-4 py-2.5 rounded-full border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition-all disabled:opacity-40"
        >
          <Ticket className="w-3.5 h-3.5" /> Generar código
        </button>
      </div>
      {noSeats && <p className="text-[11px] text-amber-600">Sin cupos disponibles. Solicita más desde Permisos.</p>}
    </div>
  );
}

function DeliveriesHistory() {
  const queryClient = useQueryClient();
  const [cancelTarget, setCancelTarget] = useState<MyDelivery | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["myCourseDeliveries"],
    queryFn: () => courseQuotaService.listMyDeliveries({ limit: 50 }),
  });

  const deliveries: MyDelivery[] = data?.data || [];

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["myCourseDeliveries"] });
    queryClient.invalidateQueries({ queryKey: ["myCourseQuotas"] });
  };

  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />;
  if (deliveries.length === 0) return <p className="text-sm text-neutral-400 italic">Aún no has entregado ningún curso.</p>;

  return (
    <>
      <div className="space-y-2">
        {deliveries.map((d) => {
          const meta = DELIVERY_STATUS_META[d.status] || DELIVERY_STATUS_META.available;
          const canCancel = d.type === "activation_code" && d.status === "available";
          return (
            <div key={`${d.type}-${d.id}`} className="flex items-center justify-between border border-neutral-100 rounded-2xl p-3 flex-wrap gap-2">
              <div>
                <p className="text-xs font-bold text-neutral-700">
                  {d.courseTitle}{d.code ? <span className="font-mono text-neutral-400 ml-2">{d.code}</span> : null}
                </p>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  {d.type === "enrollment" ? "Asignación directa" : "Código generado"}
                  {d.userEmail ? ` · ${d.userEmail}` : ""}
                  {" · "}{new Date(d.createdAt).toLocaleDateString("es-CO")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-full border", meta.className)}>
                  {meta.label}
                </span>
                {canCancel && (
                  <button
                    onClick={() => setCancelTarget(d)}
                    className="text-[10px] font-black uppercase tracking-widest text-amber-600 hover:text-amber-700"
                  >
                    Anular
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {cancelTarget && (
        <CancelCodeConfirm
          delivery={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onDone={() => { setCancelTarget(null); invalidate(); }}
        />
      )}
    </>
  );
}

function ActivationsHistory() {
  const { data, isLoading } = useQuery({
    queryKey: ["myCourseActivations"],
    queryFn: () => courseQuotaService.listMyActivations({ limit: 50 }),
  });

  const activations: MyActivation[] = data?.data || [];

  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />;
  if (activations.length === 0) return <p className="text-sm text-neutral-400 italic">Ninguno de tus clientes ha activado un curso todavía.</p>;

  return (
    <div className="space-y-2">
      {activations.map((a) => {
        const meta = DELIVERY_STATUS_META[a.status] || DELIVERY_STATUS_META.active;
        return (
          <div key={a.enrollmentId} className="flex items-center justify-between border border-neutral-100 rounded-2xl p-3 flex-wrap gap-2">
            <div>
              <p className="text-xs font-bold text-neutral-700">{a.courseTitle}</p>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                {a.userFirstName} {a.userLastName} · {a.userEmail}
                {" · vence "}{new Date(a.expiresAt).toLocaleDateString("es-CO")}
              </p>
            </div>
            <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-full border", meta.className)}>
              {meta.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function CursosContent() {
  const queryClient = useQueryClient();
  const [assignTarget, setAssignTarget] = useState<MyQuota | null>(null);
  const [generateTarget, setGenerateTarget] = useState<MyQuota | null>(null);
  const [generatedResult, setGeneratedResult] = useState<{ courseTitle: string; result: GenerateSellerCodeResult } | null>(null);
  const [historyTab, setHistoryTab] = useState<"entregas" | "activaciones">("entregas");

  const { data, isLoading } = useQuery({
    queryKey: ["myCourseQuotas"],
    queryFn: () => courseQuotaService.listMyQuotas(),
  });

  const quotas: MyQuota[] = data?.data || [];

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["myCourseQuotas"] });
    queryClient.invalidateQueries({ queryKey: ["myCourseDeliveries"] });
    queryClient.invalidateQueries({ queryKey: ["myCourseActivations"] });
  };

  return (
    <div className="flex-1 flex flex-col p-8 bg-white m-8 rounded-[2rem] border border-neutral-100 shadow-sm">
      <div className="flex items-center gap-2 mb-8">
        <h2 className="text-3xl font-black text-neutral-800 tracking-tight">Cursos</h2>
        <GraduationCap className="w-6 h-6 text-[#b946f0]" />
      </div>

      {isLoading ? (
        <Loader2 className="w-8 h-8 animate-spin text-neutral-300" />
      ) : quotas.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-neutral-200 rounded-2xl">
          <GraduationCap className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
          <p className="text-neutral-500 font-medium mb-4">Todavía no tienes cursos autorizados para vender.</p>
          <Link
            href="/permisos"
            className="inline-flex items-center gap-2 bg-[#eb0028] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs hover:scale-105 transition-all"
          >
            Solicitar activación
          </Link>
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-2 gap-4 mb-10">
            {quotas.map((q) => (
              <QuotaCard
                key={q.quotaId}
                quota={q}
                onAssign={() => setAssignTarget(q)}
                onGenerate={() => setGenerateTarget(q)}
              />
            ))}
          </div>

          <div className="flex items-center gap-6 border-b border-neutral-100 mb-6">
            {[{ key: "entregas", label: "Entregas" }, { key: "activaciones", label: "Activaciones de mis clientes" }].map((t) => (
              <button
                key={t.key}
                onClick={() => setHistoryTab(t.key as "entregas" | "activaciones")}
                className={cn(
                  "pb-3 text-xs font-black uppercase tracking-widest transition-all relative",
                  historyTab === t.key ? "text-neutral-800" : "text-neutral-300 hover:text-neutral-500"
                )}
              >
                {t.label}
                {historyTab === t.key && <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#eb0028] rounded-full" />}
              </button>
            ))}
          </div>

          {historyTab === "entregas" ? <DeliveriesHistory /> : <ActivationsHistory />}
        </>
      )}

      {assignTarget && (
        <AssignToClientForm
          quota={assignTarget}
          onClose={() => setAssignTarget(null)}
          onDone={() => { setAssignTarget(null); invalidateAll(); }}
        />
      )}

      {generateTarget && (
        <GenerateCodeForm
          quota={generateTarget}
          onClose={() => setGenerateTarget(null)}
          onGenerated={(result) => {
            setGeneratedResult({ courseTitle: generateTarget.courseTitle, result });
            setGenerateTarget(null);
            invalidateAll();
          }}
        />
      )}

      {generatedResult && (
        <GeneratedCodeModal
          courseTitle={generatedResult.courseTitle}
          result={generatedResult.result}
          onClose={() => setGeneratedResult(null)}
        />
      )}
    </div>
  );
}
