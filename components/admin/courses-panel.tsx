"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, Search, Loader2, RefreshCw, Plus, X } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coursesService, CourseAdmin, CourseStatus } from "@/services/courses.service";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const STATUS_META: Record<CourseStatus, { label: string; className: string }> = {
  draft: { label: "Borrador", className: "text-amber-600 bg-amber-50 border-amber-100" },
  published: { label: "Publicado", className: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  archived: { label: "Archivado", className: "text-neutral-500 bg-neutral-100 border-neutral-200" },
};

function CreateCourseForm({ onClose, onCreated }: { onClose: () => void; onCreated: (courseId: string) => void }) {
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [basePriceCents, setBasePriceCents] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      coursesService.createCourse({
        slug,
        title,
        description: description.trim() || undefined,
        basePriceCents: basePriceCents.trim() ? Math.round(Number(basePriceCents) * 100) : undefined,
      }),
    onSuccess: (res) => onCreated(res.data.id),
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
      setError(message || "No se pudo crear el curso");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-neutral-100">
          <h3 className="text-lg font-black text-neutral-900">Nuevo curso</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            mutation.mutate();
          }}
          className="p-6 space-y-4 overflow-y-auto"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Título</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              minLength={3}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Slug (url)</span>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              required
              minLength={3}
              pattern="^[a-z0-9]+(-[a-z0-9]+)*$"
              placeholder="curso-de-ejemplo"
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm font-mono outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Descripción (opcional)</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100 resize-none"
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Precio base (opcional, en pesos)</span>
            <input
              type="number"
              min={0}
              value={basePriceCents}
              onChange={(e) => setBasePriceCents(e.target.value)}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full bg-[#00d2ff] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-cyan-100 hover:scale-105 transition-all disabled:opacity-50"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Crear curso"}
          </button>
        </form>
      </div>
    </div>
  );
}

export function CoursesPanel() {
  const [status, setStatus] = useState<CourseStatus | "">("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const limit = 20;
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["adminCourses", status, search, page],
    queryFn: () => coursesService.listCourses({ status: status || undefined, search: search || undefined, page, limit }),
    placeholderData: (prev) => prev,
  });

  const courses: CourseAdmin[] = data?.data || [];
  const total: number = data?.total ?? 0;

  const applySearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <form onSubmit={applySearch} className="flex flex-wrap items-end gap-4">
          <div className="space-y-1 min-w-[220px]">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Buscar por título</span>
            <div className="flex items-center gap-2 bg-white border border-neutral-200 rounded-xl px-4 py-2.5">
              <Search className="w-4 h-4 text-neutral-300 flex-shrink-0" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Nombre del curso..."
                className="w-full outline-none text-xs font-bold text-neutral-700 placeholder:text-neutral-300 placeholder:font-normal"
              />
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Estado</span>
            <div className="relative">
              <select
                value={status}
                onChange={(e) => { setStatus(e.target.value as CourseStatus | ""); setPage(1); }}
                className="appearance-none bg-white border border-neutral-200 rounded-xl pl-4 pr-9 py-2.5 text-xs font-bold text-neutral-700 focus:outline-none focus:ring-2 focus:ring-cyan-100 min-w-[160px]"
              >
                <option value="">Todos</option>
                {Object.entries(STATUS_META).map(([slug, meta]) => (
                  <option key={slug} value={slug}>{meta.label}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300 pointer-events-none" />
            </div>
          </div>

          <button type="submit" className="bg-[#00d2ff] text-white px-8 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-cyan-100 hover:scale-105 transition-all">
            Buscar
          </button>
          <button
            type="button"
            onClick={() => refetch()}
            className="p-3 bg-neutral-100 text-neutral-500 rounded-xl hover:bg-neutral-200 transition-colors"
            title="Refrescar"
          >
            {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </button>
        </form>

        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 bg-neutral-900 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs hover:scale-105 transition-all"
        >
          <Plus className="w-4 h-4" /> Nuevo curso
        </button>
      </div>

      <div className="flex-1 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-neutral-100">
              {["Curso", "Slug", "Estado", "Actualizado", ""].map((head) => (
                <th key={head} className="p-4 text-left text-xs font-black text-neutral-400 uppercase tracking-widest">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={5} className="p-20 text-center"><Loader2 className="w-6 h-6 animate-spin text-neutral-300 mx-auto" /></td></tr>
            ) : courses.length === 0 ? (
              <tr><td colSpan={5} className="p-20 text-center text-neutral-300 font-medium italic">No hay cursos con estos filtros</td></tr>
            ) : (
              courses.map((c) => (
                <tr key={c.id} className="border-b border-neutral-50 hover:bg-neutral-50 transition-colors">
                  <td className="p-4 text-xs font-bold text-neutral-800">{c.title}</td>
                  <td className="p-4 text-xs font-mono text-neutral-500">{c.slug}</td>
                  <td className="p-4">
                    <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-full border", STATUS_META[c.status].className)}>
                      {STATUS_META[c.status].label}
                    </span>
                  </td>
                  <td className="p-4 text-xs font-mono text-neutral-500 whitespace-nowrap">{new Date(c.updatedAt).toLocaleDateString("es-CO")}</td>
                  <td className="p-4 text-right">
                    <Link href={`/admin/cursos/${c.id}`} className="text-[10px] font-black uppercase tracking-widest text-cyan-600 hover:text-cyan-700">
                      Gestionar
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between pt-6 mt-4 border-t border-neutral-100">
        <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
          Página {page} · {total} curso{total !== 1 ? "s" : ""} en total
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

      {showCreate && (
        <CreateCourseForm
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            queryClient.invalidateQueries({ queryKey: ["adminCourses"] });
          }}
        />
      )}
    </div>
  );
}
