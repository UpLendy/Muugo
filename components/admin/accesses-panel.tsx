"use client";

import React, { useState } from "react";
import { ChevronDown, Loader2, RefreshCw, Plus, X, AlertTriangle } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  enrollmentsService, EnrollmentAdmin, EnrollmentStatus,
} from "@/services/enrollments.service";
import { coursesService, CourseAdmin } from "@/services/courses.service";
import { TempPasswordModal, TempPasswordModalData } from "@/components/admin/temp-password-modal";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const STATUS_META: Record<EnrollmentStatus, { label: string; className: string }> = {
  active: { label: "Activo", className: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  expired: { label: "Vencido", className: "text-neutral-500 bg-neutral-100 border-neutral-200" },
  revoked: { label: "Retirado", className: "text-red-600 bg-red-50 border-red-100" },
};

function useCoursesOptions() {
  const { data } = useQuery({
    queryKey: ["adminCoursesForSelect"],
    queryFn: () => coursesService.listCourses({ limit: 100 }),
  });
  return (data?.data || []) as CourseAdmin[];
}

function AssignCourseForm({
  onClose, onAssigned,
}: {
  onClose: () => void;
  onAssigned: (result: TempPasswordModalData | null) => void;
}) {
  const courses = useCoursesOptions();
  const [courseId, setCourseId] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [durationMonths, setDurationMonths] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      enrollmentsService.assignCourse({
        courseId,
        email: email.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
        durationMonths: Number(durationMonths),
      }),
    onSuccess: (res) => {
      const { data } = res;
      if (data.userCreated && data.tempPassword) {
        onAssigned({ email: email.trim(), tempPassword: data.tempPassword, phoneNumber: phoneNumber.trim() || null });
      } else {
        onAssigned(null);
      }
    },
    onError: (err: unknown) => {
      const response = (err as { response?: { status?: number; data?: { error?: { code?: string; message?: string } } } })?.response;
      if (response?.status === 409 && response?.data?.error?.code === "AMBIGUOUS_USER_IDENTIFIER") {
        setError("Ya existe un usuario con ese correo o teléfono, pero con datos distintos a los que escribiste. Verifica el correo y el teléfono exactos del usuario existente.");
      } else {
        setError(response?.data?.error?.message || "No se pudo asignar el curso");
      }
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-neutral-100">
          <h3 className="text-lg font-black text-neutral-900">Asignar curso</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); setError(null); mutation.mutate(); }}
          className="p-6 space-y-4 overflow-y-auto"
        >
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

          <p className="text-[11px] text-neutral-400 font-medium">
            Si el correo o teléfono no pertenece a ningún usuario, se creará una cuenta nueva con contraseña temporal.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Correo</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Teléfono</span>
              <input
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Nombre (si es nuevo)</span>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Apellido (si es nuevo)</span>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Fecha de inicio (opcional)</span>
              <input
                type="date"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Duración (meses)</span>
              <input
                type="number"
                min={1}
                max={12}
                value={durationMonths}
                onChange={(e) => setDurationMonths(e.target.value)}
                required
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
              />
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
            disabled={mutation.isPending || !courseId || (!email.trim() && !phoneNumber.trim())}
            className="w-full bg-[#00d2ff] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-cyan-100 hover:scale-105 transition-all disabled:opacity-50"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Asignar curso"}
          </button>
        </form>
      </div>
    </div>
  );
}

function RenewForm({ enrollment, onClose, onDone }: { enrollment: EnrollmentAdmin; onClose: () => void; onDone: () => void }) {
  const [durationMonths, setDurationMonths] = useState("1");
  const [startsAt, setStartsAt] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      enrollmentsService.renewEnrollment(enrollment.id, {
        durationMonths: Number(durationMonths),
        startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
      }),
    onSuccess: onDone,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-neutral-900">Renovar acceso</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-neutral-400">{enrollment.user.email} · {enrollment.course.title}</p>
        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Duración (meses)</span>
            <input
              type="number" min={1} max={12} value={durationMonths}
              onChange={(e) => setDurationMonths(e.target.value)}
              required
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Nueva fecha de inicio (opcional)</span>
            <input
              type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full bg-[#00d2ff] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-cyan-100 hover:scale-105 transition-all disabled:opacity-50"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Renovar"}
          </button>
        </form>
      </div>
    </div>
  );
}

function RevokeForm({ enrollment, onClose, onDone }: { enrollment: EnrollmentAdmin; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");

  const mutation = useMutation({
    mutationFn: () => enrollmentsService.revokeEnrollment(enrollment.id, reason.trim() || undefined),
    onSuccess: onDone,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-neutral-900">Retirar acceso</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-neutral-400">{enrollment.user.email} · {enrollment.course.title}</p>
        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Motivo (opcional)</span>
            <textarea
              value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100 resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full bg-red-500 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-red-100 hover:scale-105 transition-all disabled:opacity-50"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Retirar acceso"}
          </button>
        </form>
      </div>
    </div>
  );
}

export function AccessesPanel() {
  const courses = useCoursesOptions();
  const [courseId, setCourseId] = useState("");
  const [status, setStatus] = useState<EnrollmentStatus | "">("");
  const [expiringWithinDays, setExpiringWithinDays] = useState("");
  const [page, setPage] = useState(1);
  const [showAssign, setShowAssign] = useState(false);
  const [tempPasswordData, setTempPasswordData] = useState<TempPasswordModalData | null>(null);
  const [renewing, setRenewing] = useState<EnrollmentAdmin | null>(null);
  const [revoking, setRevoking] = useState<EnrollmentAdmin | null>(null);
  const limit = 20;
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["adminEnrollments", courseId, status, expiringWithinDays, page],
    queryFn: () =>
      enrollmentsService.listEnrollments({
        courseId: courseId || undefined,
        status: status || undefined,
        expiringWithinDays: expiringWithinDays ? Number(expiringWithinDays) : undefined,
        page,
        limit,
      }),
    placeholderData: (prev) => prev,
  });

  const enrollments: EnrollmentAdmin[] = data?.data || [];
  const total: number = data?.total ?? 0;

  const invalidateList = () => queryClient.invalidateQueries({ queryKey: ["adminEnrollments"] });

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
                onChange={(e) => { setStatus(e.target.value as EnrollmentStatus | ""); setPage(1); }}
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
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Por vencer en (días)</span>
            <input
              type="number"
              min={1}
              value={expiringWithinDays}
              onChange={(e) => { setExpiringWithinDays(e.target.value); setPage(1); }}
              placeholder="ej. 7"
              className="bg-white border border-neutral-200 rounded-xl px-4 py-2.5 text-xs font-bold text-neutral-700 outline-none focus:ring-2 focus:ring-cyan-100 w-28"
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
        </div>

        <button
          onClick={() => setShowAssign(true)}
          className="inline-flex items-center gap-2 bg-neutral-900 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs hover:scale-105 transition-all"
        >
          <Plus className="w-4 h-4" /> Asignar curso
        </button>
      </div>

      <div className="flex-1 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-neutral-100">
              {["Usuario", "Curso", "Estado", "Inicio", "Vence", "Origen", ""].map((head) => (
                <th key={head} className="p-4 text-left text-xs font-black text-neutral-400 uppercase tracking-widest">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="p-20 text-center"><Loader2 className="w-6 h-6 animate-spin text-neutral-300 mx-auto" /></td></tr>
            ) : enrollments.length === 0 ? (
              <tr><td colSpan={7} className="p-20 text-center text-neutral-300 font-medium italic">No hay accesos con estos filtros</td></tr>
            ) : (
              enrollments.map((en) => (
                <tr key={en.id} className="border-b border-neutral-50 hover:bg-neutral-50 transition-colors">
                  <td className="p-4">
                    <p className="text-xs font-bold text-neutral-800">{en.user.firstName} {en.user.lastName}</p>
                    <p className="text-[11px] text-neutral-400">{en.user.email}</p>
                  </td>
                  <td className="p-4 text-xs font-bold text-neutral-700">{en.course.title}</td>
                  <td className="p-4">
                    <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-full border", STATUS_META[en.status].className)}>
                      {STATUS_META[en.status].label}
                    </span>
                  </td>
                  <td className="p-4 text-xs font-mono text-neutral-500 whitespace-nowrap">{new Date(en.startsAt).toLocaleDateString("es-CO")}</td>
                  <td className="p-4 text-xs font-mono text-neutral-500 whitespace-nowrap">{new Date(en.expiresAt).toLocaleDateString("es-CO")}</td>
                  <td className="p-4 text-[11px] font-bold text-neutral-400 uppercase">{en.source}</td>
                  <td className="p-4 text-right whitespace-nowrap">
                    <button onClick={() => setRenewing(en)} className="text-[10px] font-black uppercase tracking-widest text-cyan-600 hover:text-cyan-700 mr-3">
                      Renovar
                    </button>
                    {en.status !== "revoked" && (
                      <button onClick={() => setRevoking(en)} className="text-[10px] font-black uppercase tracking-widest text-red-500 hover:text-red-600">
                        Retirar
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
          Página {page} · {total} resultado{total !== 1 ? "s" : ""}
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

      {showAssign && (
        <AssignCourseForm
          onClose={() => setShowAssign(false)}
          onAssigned={(result) => {
            setShowAssign(false);
            invalidateList();
            if (result) setTempPasswordData(result);
          }}
        />
      )}

      {tempPasswordData && (
        <TempPasswordModal data={tempPasswordData} onClose={() => setTempPasswordData(null)} />
      )}

      {renewing && (
        <RenewForm
          enrollment={renewing}
          onClose={() => setRenewing(null)}
          onDone={() => { setRenewing(null); invalidateList(); }}
        />
      )}

      {revoking && (
        <RevokeForm
          enrollment={revoking}
          onClose={() => setRevoking(null)}
          onDone={() => { setRevoking(null); invalidateList(); }}
        />
      )}
    </div>
  );
}
