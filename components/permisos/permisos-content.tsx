"use client";

import React, { useState } from "react";
import { ShieldCheck, Plus, X, Loader2, Clock, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  resellerPermissionsService, SalesChannel, ResellerApplication, SellerPermission,
} from "@/services/reseller-permissions.service";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const APPLICATION_STATUS_META: Record<ResellerApplication["status"], { label: string; className: string; icon: typeof CheckCircle2 }> = {
  pending:  { label: "En revisión", className: "text-amber-600 bg-amber-50 border-amber-100",     icon: Clock },
  approved: { label: "Aprobada",    className: "text-emerald-600 bg-emerald-50 border-emerald-100", icon: CheckCircle2 },
  rejected: { label: "Rechazada",   className: "text-red-600 bg-red-50 border-red-100",             icon: XCircle },
};

const PERMISSION_STATUS_META: Record<SellerPermission["status"], { label: string; className: string }> = {
  active:    { label: "Activo",     className: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  suspended: { label: "Suspendido", className: "text-amber-600 bg-amber-50 border-amber-100" },
  revoked:   { label: "Retirado",   className: "text-red-600 bg-red-50 border-red-100" },
};

const CHANNEL_OPTIONS: { value: SalesChannel; label: string }[] = [
  { value: "whatsapp",      label: "WhatsApp" },
  { value: "social_media",  label: "Redes sociales" },
  { value: "physical_store", label: "Tienda física" },
  { value: "other",         label: "Otro" },
];

function permissionLabel(p: SellerPermission): string {
  if (p.courseTitle) return `Curso: ${p.courseTitle}`;
  if (p.productName) return `Producto: ${p.productName}`;
  if (p.categoryName) return `Categoría: ${p.categoryName}`;
  return "—";
}

function ApplicationForm({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [fullName, setFullName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Colombia");
  const [isExistingCustomer, setIsExistingCustomer] = useState(false);
  const [existingCustomerWhatsapp, setExistingCustomerWhatsapp] = useState("");
  const [referralSource, setReferralSource] = useState("");
  const [requestedScopeText, setRequestedScopeText] = useState("");
  const [isAlreadySelling, setIsAlreadySelling] = useState(false);
  const [channels, setChannels] = useState<SalesChannel[]>([]);
  const [error, setError] = useState<string | null>(null);

  const toggleChannel = (c: SalesChannel) => {
    setChannels((prev) => prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]);
  };

  const mutation = useMutation({
    mutationFn: () => resellerPermissionsService.createApplication({
      fullName: fullName.trim(),
      whatsapp: whatsapp.trim(),
      city: city.trim(),
      country: country.trim(),
      isExistingCustomer,
      existingCustomerWhatsapp: isExistingCustomer ? (existingCustomerWhatsapp.trim() || undefined) : undefined,
      referralSource: referralSource.trim(),
      requestedScopeText: requestedScopeText.trim(),
      isAlreadySelling,
      channels,
    }),
    onSuccess: onDone,
    onError: (err: unknown) => {
      const response = (err as { response?: { data?: { error?: { code?: string; message?: string } } } })?.response;
      if (response?.data?.error?.code === "PENDING_APPLICATION_EXISTS") {
        setError("Ya tienes una solicitud en revisión. Espera a que el equipo de Muugo la resuelva.");
      } else {
        setError(response?.data?.error?.message || "No se pudo enviar la solicitud");
      }
    },
  });

  const canSubmit = fullName.trim() && whatsapp.trim() && city.trim() && country.trim()
    && referralSource.trim() && requestedScopeText.trim() && channels.length > 0
    && (!isExistingCustomer || existingCustomerWhatsapp.trim());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-neutral-100 flex-shrink-0">
          <h3 className="text-lg font-black text-neutral-900">Solicitar activación</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); setError(null); mutation.mutate(); }}
          className="p-6 space-y-4 overflow-y-auto"
        >
          <p className="text-[11px] text-neutral-400 -mt-1">Contacto y ubicación</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Nombre completo *</span>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">WhatsApp *</span>
              <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} required
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Ciudad *</span>
              <input value={city} onChange={(e) => setCity(e.target.value)} required
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">País *</span>
              <input value={country} onChange={(e) => setCountry(e.target.value)} required
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
            </div>
          </div>

          <p className="text-[11px] text-neutral-400 pt-2">Relación con Dismanet</p>
          <label className="flex items-center gap-2 text-xs font-bold text-neutral-700">
            <input type="checkbox" checked={isExistingCustomer} onChange={(e) => setIsExistingCustomer(e.target.checked)} />
            Ya soy cliente de Dismanet / Refácil
          </label>
          {isExistingCustomer && (
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">WhatsApp con el que compras *</span>
              <input value={existingCustomerWhatsapp} onChange={(e) => setExistingCustomerWhatsapp(e.target.value)} required
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
            </div>
          )}

          <p className="text-[11px] text-neutral-400 pt-2">Origen e interés</p>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">¿Cómo conociste Muugo? *</span>
            <input value={referralSource} onChange={(e) => setReferralSource(e.target.value)} required
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100" />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">¿Qué quieres vender? *</span>
            <textarea value={requestedScopeText} onChange={(e) => setRequestedScopeText(e.target.value)} required rows={3}
              placeholder="Ej: recargas Claro, el curso de Excel, pines de PlayStation..."
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100 resize-none" />
          </div>

          <p className="text-[11px] text-neutral-400 pt-2">Actividad comercial</p>
          <label className="flex items-center gap-2 text-xs font-bold text-neutral-700">
            <input type="checkbox" checked={isAlreadySelling} onChange={(e) => setIsAlreadySelling(e.target.checked)} />
            Ya vendo este tipo de productos por mi cuenta
          </label>
          <div className="space-y-2">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Canales de venta *</span>
            <div className="flex flex-wrap gap-2">
              {CHANNEL_OPTIONS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => toggleChannel(c.value)}
                  className={cn(
                    "text-[11px] font-black uppercase tracking-widest px-3 py-2 rounded-full border transition-all",
                    channels.includes(c.value)
                      ? "text-cyan-600 bg-cyan-50 border-cyan-200"
                      : "text-neutral-400 bg-white border-neutral-200 hover:bg-neutral-50"
                  )}
                >
                  {channels.includes(c.value) ? "✓ " : ""}{c.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-2xl p-3">
              <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-red-700 font-medium">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={mutation.isPending || !canSubmit}
            className="w-full bg-[#eb0028] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-red-100 hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Enviar solicitud"}
          </button>
        </form>
      </div>
    </div>
  );
}

export function PermisosContent() {
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const applicationsQuery = useQuery({
    queryKey: ["myResellerApplications"],
    queryFn: () => resellerPermissionsService.listMyApplications(),
  });
  const permissionsQuery = useQuery({
    queryKey: ["myPermissions"],
    queryFn: () => resellerPermissionsService.listMyPermissions(),
  });

  const applications = applicationsQuery.data?.data || [];
  const permissions = permissionsQuery.data?.data || [];
  const hasPending = applications.some((a) => a.status === "pending");

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["myResellerApplications"] });
    queryClient.invalidateQueries({ queryKey: ["myPermissions"] });
  };

  return (
    <div className="flex-1 flex flex-col p-8 bg-white m-8 rounded-[2rem] border border-neutral-100 shadow-sm">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <h2 className="text-3xl font-black text-neutral-800 tracking-tight">Permisos de revendedor</h2>
          <ShieldCheck className="w-6 h-6 text-[#b946f0]" />
        </div>
        <button
          onClick={() => setShowForm(true)}
          disabled={hasPending}
          title={hasPending ? "Ya tienes una solicitud en revisión" : undefined}
          className="inline-flex items-center gap-2 bg-[#eb0028] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs hover:scale-105 transition-all disabled:opacity-40 disabled:hover:scale-100 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" /> Solicitar activación
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Mis solicitudes</span>
          <div className="mt-4 space-y-3">
            {applicationsQuery.isLoading ? (
              <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
            ) : applications.length === 0 ? (
              <p className="text-sm text-neutral-400 italic">Aún no has enviado ninguna solicitud.</p>
            ) : (
              applications.map((a) => {
                const meta = APPLICATION_STATUS_META[a.status];
                const Icon = meta.icon;
                return (
                  <div key={a.id} className="border border-neutral-100 rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-1 rounded-full border", meta.className)}>
                        <Icon className="w-3 h-3" /> {meta.label}
                      </span>
                      <span className="text-[10px] text-neutral-400 font-mono">{new Date(a.createdAt).toLocaleDateString("es-CO")}</span>
                    </div>
                    <p className="text-xs text-neutral-600 mt-2 line-clamp-2">{a.requestedScopeText}</p>
                    {a.status === "rejected" && a.reviewNote && (
                      <p className="text-[11px] text-red-500 mt-2"><strong>Nota:</strong> {a.reviewNote}</p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div>
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Productos habilitados</span>
          <div className="mt-4 space-y-2">
            {permissionsQuery.isLoading ? (
              <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
            ) : permissions.length === 0 ? (
              <p className="text-sm text-neutral-400 italic">
                Todavía no tienes permisos otorgados. Solicita tu activación para empezar a vender.
              </p>
            ) : (
              permissions.map((p) => (
                <div key={p.id} className="flex items-center justify-between border border-neutral-100 rounded-2xl p-3">
                  <span className="text-xs font-bold text-neutral-700">{permissionLabel(p)}</span>
                  <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-full border", PERMISSION_STATUS_META[p.status].className)}>
                    {PERMISSION_STATUS_META[p.status].label}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showForm && (
        <ApplicationForm
          onClose={() => setShowForm(false)}
          onDone={() => { setShowForm(false); invalidate(); }}
        />
      )}
    </div>
  );
}
