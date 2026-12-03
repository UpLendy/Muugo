"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { myCoursesService, MyCourse } from "@/services/my-courses.service";
import { usePublicSettings } from "@/hooks/use-public-settings";
import {
  GraduationCap,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  MessageCircle,
  PlayCircle,
} from "lucide-react";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
}

const STATUS_META: Record<MyCourse["status"], { label: (c: MyCourse) => string; className: string }> = {
  active: {
    label: (c) => `Vence el ${formatDate(c.expiresAt)}`,
    className: "text-emerald-600 bg-emerald-50 border-emerald-100",
  },
  scheduled: {
    label: (c) => `Disponible desde ${formatDate(c.availableFrom ?? c.startsAt)}`,
    className: "text-amber-600 bg-amber-50 border-amber-100",
  },
  expired: {
    label: () => "Vencido",
    className: "text-neutral-500 bg-neutral-100 border-neutral-200",
  },
  revoked: {
    label: () => "Acceso retirado",
    className: "text-red-600 bg-red-50 border-red-100",
  },
};

function extractErrorMessage(err: unknown): string {
  const apiError = (err as { response?: { data?: { error?: { code?: string; message?: string } } } })?.response?.data
    ?.error;
  switch (apiError?.code) {
    case "ACTIVATION_CODE_NOT_FOUND":
      return "Ese código no existe. Revisa que esté bien escrito.";
    case "ACTIVATION_CODE_ALREADY_REDEEMED":
      return "Ese código ya fue usado.";
    case "ACTIVATION_CODE_DISABLED":
      return "Ese código fue deshabilitado.";
    case "ACTIVATION_CODE_EXPIRED":
      return "Ese código ya venció.";
    default:
      return apiError?.message || "No se pudo activar el código. Intenta de nuevo.";
  }
}

function CourseCover({ course }: { course: MyCourse }) {
  if (course.coverImageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={course.coverImageUrl} alt={course.title} className="w-full h-32 object-cover" />;
  }
  return (
    <div className="w-full h-32 bg-gradient-to-br from-[#658cff] to-[#00d2ff] flex items-center justify-center text-white/70">
      <GraduationCap className="w-10 h-10" />
    </div>
  );
}

export function MisCursosContent() {
  const { data, isLoading } = useQuery({
    queryKey: ["myCourses"],
    queryFn: myCoursesService.listMyCourses,
  });
  const courses = data ?? [];

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeSuccess, setCodeSuccess] = useState(false);
  const queryClient = useQueryClient();

  const redeemMutation = useMutation({
    mutationFn: () => myCoursesService.redeemActivationCode(code.trim()),
    onSuccess: () => {
      setCodeError(null);
      setCodeSuccess(true);
      setCode("");
      queryClient.invalidateQueries({ queryKey: ["myCourses"] });
    },
    onError: (err) => {
      setCodeSuccess(false);
      setCodeError(extractErrorMessage(err));
    },
  });

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    redeemMutation.mutate();
  };

  const { data: publicSettings } = usePublicSettings();
  const supportWhatsapp = publicSettings?.supportWhatsapp ?? "";
  const waHref = (courseTitle: string) =>
    `https://wa.me/${supportWhatsapp}?text=${encodeURIComponent(
      `Hola, mi acceso al curso "${courseTitle}" está vencido. ¿Me ayudan a renovarlo?`
    )}`;

  return (
    <div className="p-4 sm:p-8 space-y-6 max-w-5xl mx-auto w-full">
      <div>
        <h1 className="text-2xl font-black text-neutral-900">Mis cursos</h1>
        <p className="text-neutral-500 font-medium mt-1">Aquí puedes ver y estudiar los cursos a los que tienes acceso.</p>
      </div>

      <form
        onSubmit={handleRedeem}
        className="bg-white border border-neutral-200 rounded-[2rem] p-6 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
      >
        <div className="flex-1 space-y-1.5">
          <label className="text-xs font-black text-neutral-400 uppercase tracking-widest ml-1">
            Activar curso con código
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setCodeError(null);
              setCodeSuccess(false);
            }}
            placeholder="Ej: MUUGO-ABC123"
            className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-mono tracking-wide outline-none focus:ring-2 focus:ring-[#eb0028]/20 focus:border-[#eb0028]"
          />
        </div>
        <button
          type="submit"
          disabled={redeemMutation.isPending || !code.trim()}
          className="inline-flex items-center justify-center gap-2 bg-[#eb0028] hover:bg-[#d10023] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-[#eb0028]/20 disabled:opacity-60 transition-all"
        >
          {redeemMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          Activar
        </button>
      </form>

      {codeError && (
        <div className="bg-red-50 text-red-600 p-4 rounded-2xl flex items-start gap-2 text-sm font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>{codeError}</p>
        </div>
      )}
      {codeSuccess && (
        <div className="bg-emerald-50 text-emerald-600 p-4 rounded-2xl flex items-start gap-2 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <p>¡Listo! Tu curso ya está disponible.</p>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-neutral-400" />
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white border border-neutral-100 rounded-[2rem] p-12 text-center flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-[#658cff]/10 flex items-center justify-center text-[#658cff]">
            <GraduationCap className="w-8 h-8" />
          </div>
          <h2 className="font-black text-lg text-neutral-900">Todavía no tienes cursos</h2>
          <p className="text-neutral-400 max-w-sm">
            Si ya compraste un curso o te dieron un código de activación, úsalo arriba para empezar a estudiar.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => {
            const meta = STATUS_META[course.status];
            const canEnter = course.status === "active";
            const isExpired = course.status === "expired";

            const inner = (
              <div className="bg-white border border-neutral-100 rounded-[2rem] overflow-hidden flex flex-col h-full group">
                <div className="relative">
                  <CourseCover course={course} />
                  {canEnter && (
                    <div className="absolute inset-0 bg-neutral-900/0 group-hover:bg-neutral-900/20 transition-colors flex items-center justify-center">
                      <PlayCircle className="w-10 h-10 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  )}
                  {!canEnter && (
                    <div className="absolute top-2 right-2 bg-white/90 rounded-full p-1.5">
                      <Lock className="w-3.5 h-3.5 text-neutral-500" />
                    </div>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col gap-3">
                  <h3 className="font-black text-neutral-900 leading-snug">{course.title}</h3>
                  <span
                    className={`inline-flex items-center gap-1.5 self-start text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${meta.className}`}
                  >
                    {course.status === "scheduled" && <Clock className="w-3 h-3" />}
                    {meta.label(course)}
                  </span>
                  {isExpired && (
                    <a
                      href={waHref(course.title)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="mt-auto inline-flex items-center justify-center gap-1.5 bg-emerald-500 text-white px-4 py-2 rounded-full font-black uppercase tracking-widest text-[10px] hover:scale-105 transition-transform self-start"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Renovar por WhatsApp
                    </a>
                  )}
                </div>
              </div>
            );

            return canEnter ? (
              <Link key={course.enrollmentId} href={`/mis-cursos/${course.courseId}`}>
                {inner}
              </Link>
            ) : (
              <div key={course.enrollmentId}>{inner}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}
