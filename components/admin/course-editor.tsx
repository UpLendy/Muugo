"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Loader2, ChevronDown, ChevronUp, Trash2, Plus, Pencil, Check, X, ImageIcon,
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  coursesService, CourseAdminWithStructure, CourseStatus, LessonAdmin, ModuleAdmin,
} from "@/services/courses.service";
import { uploadService } from "@/services/upload.service";
import { VideoUploader } from "@/components/admin/video-uploader";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const STATUS_META: Record<CourseStatus, { label: string; className: string }> = {
  draft: { label: "Borrador", className: "text-amber-600 bg-amber-50 border-amber-100" },
  published: { label: "Publicado", className: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  archived: { label: "Archivado", className: "text-neutral-500 bg-neutral-100 border-neutral-200" },
};

function reorderAfterMove<T extends { id: string }>(items: T[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function LessonRow({
  lesson, index, total, onMove, onRenamed, onDeleted, onVideoUploaded,
}: {
  lesson: LessonAdmin;
  index: number;
  total: number;
  onMove: (direction: -1 | 1) => void;
  onRenamed: () => void;
  onDeleted: () => void;
  onVideoUploaded: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(lesson.title);

  const renameMutation = useMutation({
    mutationFn: () => coursesService.updateLesson(lesson.id, { title }),
    onSuccess: () => { setEditing(false); onRenamed(); },
  });

  const deleteMutation = useMutation({
    mutationFn: () => coursesService.deleteLesson(lesson.id),
    onSuccess: onDeleted,
  });

  return (
    <div className="flex items-center gap-3 py-3 px-4 border-b border-neutral-50 last:border-b-0">
      <div className="flex flex-col">
        <button onClick={() => onMove(-1)} disabled={index === 0} className="text-neutral-300 hover:text-neutral-600 disabled:opacity-30">
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <button onClick={() => onMove(1)} disabled={index === total - 1} className="text-neutral-300 hover:text-neutral-600 disabled:opacity-30">
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 min-w-0">
        {editing ? (
          <div className="flex items-center gap-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex-1 bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-1.5 text-xs font-bold outline-none focus:ring-2 focus:ring-cyan-100"
            />
            <button onClick={() => renameMutation.mutate()} disabled={renameMutation.isPending} className="text-emerald-600 hover:text-emerald-700">
              {renameMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            </button>
            <button onClick={() => { setEditing(false); setTitle(lesson.title); }} className="text-neutral-400 hover:text-neutral-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-neutral-700 truncate">{lesson.title}</span>
            <button onClick={() => setEditing(true)} className="text-neutral-300 hover:text-neutral-600">
              <Pencil className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      <VideoUploader lessonId={lesson.id} hasVideo={!!lesson.videoKey} onUploaded={onVideoUploaded} />

      <button
        onClick={() => { if (confirm(`¿Eliminar la lección "${lesson.title}"?`)) deleteMutation.mutate(); }}
        disabled={deleteMutation.isPending}
        className="text-neutral-300 hover:text-red-500 flex-shrink-0"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

function ModuleBlock({
  mod, index, total, onMove, onRenamed, onDeleted, onChanged,
}: {
  mod: ModuleAdmin;
  index: number;
  total: number;
  onMove: (direction: -1 | 1) => void;
  onRenamed: () => void;
  onDeleted: () => void;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(mod.title);
  const [newLessonTitle, setNewLessonTitle] = useState("");

  const renameMutation = useMutation({
    mutationFn: () => coursesService.updateModule(mod.id, title),
    onSuccess: () => { setEditing(false); onRenamed(); },
  });

  const deleteMutation = useMutation({
    mutationFn: () => coursesService.deleteModule(mod.id),
    onSuccess: onDeleted,
  });

  const addLessonMutation = useMutation({
    mutationFn: () => coursesService.createLesson(mod.id, { title: newLessonTitle }),
    onSuccess: () => { setNewLessonTitle(""); onChanged(); },
  });

  const reorderLessonsMutation = useMutation({
    mutationFn: (order: { id: string; position: number }[]) => coursesService.reorderLessons(mod.id, order),
    onSuccess: onChanged,
  });

  const moveLesson = (lessonIndex: number, direction: -1 | 1) => {
    const sorted = [...mod.lessons].sort((a, b) => a.position - b.position);
    const next = reorderAfterMove(sorted, lessonIndex, direction);
    if (next === sorted) return;
    reorderLessonsMutation.mutate(next.map((l, i) => ({ id: l.id, position: i })));
  };

  const sortedLessons = [...mod.lessons].sort((a, b) => a.position - b.position);
  const missingVideoCount = sortedLessons.filter((l) => !l.videoKey).length;

  return (
    <div className="border border-neutral-100 rounded-2xl overflow-hidden">
      <div className="flex items-center gap-3 p-4 bg-neutral-50">
        <div className="flex flex-col">
          <button onClick={() => onMove(-1)} disabled={index === 0} className="text-neutral-300 hover:text-neutral-600 disabled:opacity-30">
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => onMove(1)} disabled={index === total - 1} className="text-neutral-300 hover:text-neutral-600 disabled:opacity-30">
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {editing ? (
          <div className="flex items-center gap-2 flex-1">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex-1 bg-white border border-neutral-200 rounded-lg px-3 py-1.5 text-sm font-black outline-none focus:ring-2 focus:ring-cyan-100"
            />
            <button onClick={() => renameMutation.mutate()} disabled={renameMutation.isPending} className="text-emerald-600 hover:text-emerald-700">
              {renameMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            </button>
            <button onClick={() => { setEditing(false); setTitle(mod.title); }} className="text-neutral-400 hover:text-neutral-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-1">
            <h4 className="text-sm font-black text-neutral-800">{mod.title}</h4>
            <button onClick={() => setEditing(true)} className="text-neutral-300 hover:text-neutral-600">
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {missingVideoCount > 0 && (
          <span className="text-[10px] font-black uppercase text-amber-600 bg-amber-50 border border-amber-100 px-2 py-1 rounded-full">
            {missingVideoCount} sin video
          </span>
        )}

        <button
          onClick={() => { if (confirm(`¿Eliminar el módulo "${mod.title}" y todas sus lecciones?`)) deleteMutation.mutate(); }}
          disabled={deleteMutation.isPending}
          className="text-neutral-300 hover:text-red-500"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div>
        {sortedLessons.length === 0 ? (
          <p className="text-xs text-neutral-300 italic px-4 py-4">Este módulo todavía no tiene lecciones.</p>
        ) : (
          sortedLessons.map((lesson, i) => (
            <LessonRow
              key={lesson.id}
              lesson={lesson}
              index={i}
              total={sortedLessons.length}
              onMove={(direction) => moveLesson(i, direction)}
              onRenamed={onChanged}
              onDeleted={onChanged}
              onVideoUploaded={onChanged}
            />
          ))
        )}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); if (newLessonTitle.trim()) addLessonMutation.mutate(); }}
        className="flex items-center gap-2 p-4 border-t border-neutral-50"
      >
        <input
          value={newLessonTitle}
          onChange={(e) => setNewLessonTitle(e.target.value)}
          placeholder="Título de la nueva lección..."
          className="flex-1 bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-cyan-100"
        />
        <button
          type="submit"
          disabled={addLessonMutation.isPending || !newLessonTitle.trim()}
          className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-widest px-3 py-2 rounded-full border border-cyan-200 text-cyan-600 bg-cyan-50 hover:bg-cyan-100 transition-colors disabled:opacity-50"
        >
          <Plus className="w-3 h-3" /> Lección
        </button>
      </form>
    </div>
  );
}

export function CourseEditorView({ courseId }: { courseId: string }) {
  const queryClient = useQueryClient();
  const [newModuleTitle, setNewModuleTitle] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["adminCourse", courseId],
    queryFn: () => coursesService.getCourse(courseId),
  });

  const course: CourseAdminWithStructure | undefined = data?.data;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["adminCourse", courseId] });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [status, setStatus] = useState<CourseStatus>("draft");
  const [fieldsDirty, setFieldsDirty] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  React.useEffect(() => {
    if (course && !fieldsDirty) {
      setTitle(course.title);
      setDescription(course.description || "");
      setPriceInput(course.basePriceCents != null ? String(Number(course.basePriceCents) / 100) : "");
      setStatus(course.status);
    }
  }, [course, fieldsDirty]);

  const updateCourseMutation = useMutation({
    mutationFn: () =>
      coursesService.updateCourse(courseId, {
        title,
        description: description.trim() || undefined,
        basePriceCents: priceInput.trim() ? Math.round(Number(priceInput) * 100) : undefined,
        status,
      }),
    onSuccess: () => { setFieldsDirty(false); setSaveError(null); invalidate(); },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
      setSaveError(message || "No se pudo guardar el curso");
    },
  });

  const addModuleMutation = useMutation({
    mutationFn: () => coursesService.createModule(courseId, newModuleTitle),
    onSuccess: () => { setNewModuleTitle(""); invalidate(); },
  });

  const reorderModulesMutation = useMutation({
    mutationFn: (order: { id: string; position: number }[]) => coursesService.reorderModules(courseId, order),
    onSuccess: invalidate,
  });

  const moveModule = (modIndex: number, direction: -1 | 1) => {
    if (!course) return;
    const sorted = [...course.modules].sort((a, b) => a.position - b.position);
    const next = reorderAfterMove(sorted, modIndex, direction);
    if (next === sorted) return;
    reorderModulesMutation.mutate(next.map((m, i) => ({ id: m.id, position: i })));
  };

  const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverError(null);
    setCoverUploading(true);
    setCoverPreview(URL.createObjectURL(file));
    try {
      const presigned = await uploadService.getPresignedUrl("course-cover", courseId, file.name, file.type);
      await uploadService.uploadToS3(presigned.uploadUrl, file);
      await coursesService.updateCourse(courseId, { coverImageKey: presigned.key });
      invalidate();
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : "No se pudo subir la portada");
    } finally {
      setCoverUploading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-20">
        <Loader2 className="w-8 h-8 animate-spin text-neutral-300" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-20 gap-4">
        <p className="text-neutral-400 font-medium italic">Curso no encontrado.</p>
        <Link href="/admin" className="text-xs font-black uppercase tracking-widest text-cyan-600 hover:text-cyan-700">
          Volver a administración
        </Link>
      </div>
    );
  }

  const sortedModules = [...course.modules].sort((a, b) => a.position - b.position);

  return (
    <div className="flex-1 flex flex-col p-8 bg-white m-8 rounded-[2rem] border border-neutral-100 shadow-sm gap-10">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin" className="text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-neutral-600 inline-flex items-center gap-1 mb-3">
            ← Volver a administración
          </Link>
          <h2 className="text-3xl font-black text-neutral-800">{course.title}</h2>
          <p className="text-xs text-neutral-400 font-mono mt-1">{course.slug}</p>
        </div>
        <span className={cn("text-[10px] font-black uppercase px-3 py-1.5 rounded-full border", STATUS_META[course.status].className)}>
          {STATUS_META[course.status].label}
        </span>
      </div>

      {/* Datos del curso */}
      <form
        onSubmit={(e) => { e.preventDefault(); updateCourseMutation.mutate(); }}
        className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-neutral-50 p-6 rounded-[2rem] border border-neutral-100"
      >
        <div className="space-y-1">
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Título</span>
          <input
            value={title}
            onChange={(e) => { setTitle(e.target.value); setFieldsDirty(true); }}
            className="w-full bg-white border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
          />
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Estado</span>
          <div className="relative">
            <select
              value={status}
              onChange={(e) => { setStatus(e.target.value as CourseStatus); setFieldsDirty(true); }}
              className="w-full appearance-none bg-white border border-neutral-200 rounded-xl pl-4 pr-9 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
            >
              {Object.entries(STATUS_META).map(([slug, meta]) => (
                <option key={slug} value={slug}>{meta.label}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300 pointer-events-none" />
          </div>
        </div>

        <div className="space-y-1 md:col-span-2">
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Descripción</span>
          <textarea
            value={description}
            onChange={(e) => { setDescription(e.target.value); setFieldsDirty(true); }}
            rows={3}
            className="w-full bg-white border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100 resize-none"
          />
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Precio base (pesos)</span>
          <input
            type="number"
            min={0}
            value={priceInput}
            onChange={(e) => { setPriceInput(e.target.value); setFieldsDirty(true); }}
            className="w-full bg-white border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
          />
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Portada</span>
          <div className="flex items-center gap-3">
            {coverPreview || course.coverImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverPreview || course.coverImageUrl || ""} alt="Portada" className="w-14 h-14 object-cover rounded-xl border border-neutral-200" />
            ) : (
              <div className="w-14 h-14 rounded-xl border border-neutral-200 bg-white flex items-center justify-center text-neutral-300">
                <ImageIcon className="w-5 h-5" />
              </div>
            )}
            <div className="flex-1">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest px-3 py-2 rounded-full border border-cyan-200 text-cyan-600 bg-cyan-50 hover:bg-cyan-100 transition-colors cursor-pointer">
                {coverUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                {course.coverImageKey ? "Reemplazar portada" : "Subir portada"}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={handleCoverChange} disabled={coverUploading} />
              </label>
              {coverError && <p className="text-[11px] text-red-600 mt-1">{coverError}</p>}
            </div>
          </div>
        </div>

        <div className="md:col-span-2 space-y-3">
          {saveError && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{saveError}</p>
          )}
          <button
            type="submit"
            disabled={updateCourseMutation.isPending}
            className="bg-[#00d2ff] text-white px-8 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-cyan-100 hover:scale-105 transition-all disabled:opacity-50"
          >
            {updateCourseMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Guardar cambios"}
          </button>
        </div>
      </form>

      {/* Módulos y lecciones */}
      <div className="space-y-4">
        <h3 className="text-sm font-black text-neutral-800 uppercase tracking-widest">Módulos y lecciones</h3>

        {sortedModules.length === 0 ? (
          <p className="text-xs text-neutral-300 italic">Este curso todavía no tiene módulos.</p>
        ) : (
          <div className="space-y-4">
            {sortedModules.map((mod, i) => (
              <ModuleBlock
                key={mod.id}
                mod={mod}
                index={i}
                total={sortedModules.length}
                onMove={(direction) => moveModule(i, direction)}
                onRenamed={invalidate}
                onDeleted={invalidate}
                onChanged={invalidate}
              />
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => { e.preventDefault(); if (newModuleTitle.trim()) addModuleMutation.mutate(); }}
          className="flex items-center gap-2 bg-neutral-50 p-4 rounded-2xl border border-neutral-100"
        >
          <input
            value={newModuleTitle}
            onChange={(e) => setNewModuleTitle(e.target.value)}
            placeholder="Título del nuevo módulo..."
            className="flex-1 bg-white border border-neutral-200 rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
          />
          <button
            type="submit"
            disabled={addModuleMutation.isPending || !newModuleTitle.trim()}
            className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-widest px-4 py-2.5 rounded-full border border-cyan-200 text-cyan-600 bg-cyan-50 hover:bg-cyan-100 transition-colors disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" /> Módulo
          </button>
        </form>
      </div>
    </div>
  );
}
