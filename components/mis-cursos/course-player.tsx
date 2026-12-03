"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { myCoursesService, MyCourseLesson } from "@/services/my-courses.service";
import { usePublicSettings } from "@/hooks/use-public-settings";
import { ArrowLeft, CheckCircle2, Loader2, Lock, MessageCircle, PlayCircle, AlertCircle } from "lucide-react";

function formatDuration(seconds: number | null) {
  if (!seconds) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// La URL firmada vence a los ~10 min (expiresInSeconds); la renovamos un poco
// antes para que el video nunca se corte mientras se está reproduciendo.
const REFRESH_MARGIN_SECONDS = 30;

export function CoursePlayer({ courseId }: { courseId: string }) {
  const {
    data: course,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["myCourse", courseId],
    queryFn: () => myCoursesService.getMyCourse(courseId),
  });

  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [loadingPlayback, setLoadingPlayback] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const allLessons: { lesson: MyCourseLesson; moduleTitle: string }[] =
    course?.modules.flatMap((m) => m.lessons.map((lesson) => ({ lesson, moduleTitle: m.title }))) ?? [];
  const activeLesson = allLessons.find((l) => l.lesson.id === activeLessonId)?.lesson ?? null;

  const clearRefreshTimer = useCallback(() => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  }, []);

  const loadLesson = useCallback(
    async (lessonId: string, preservePlayback: boolean) => {
      setLoadingPlayback(!preservePlayback);
      setPlaybackError(null);
      try {
        const playback = await myCoursesService.getLessonPlayback(courseId, lessonId);
        const video = videoRef.current;
        const resumeAt = preservePlayback ? video?.currentTime ?? 0 : 0;
        const wasPlaying = preservePlayback ? !!video && !video.paused : false;

        setVideoUrl(playback.url);

        if (preservePlayback) {
          requestAnimationFrame(() => {
            const v = videoRef.current;
            if (!v) return;
            const onLoaded = () => {
              v.currentTime = resumeAt;
              if (wasPlaying) v.play().catch(() => {});
              v.removeEventListener("loadedmetadata", onLoaded);
            };
            v.addEventListener("loadedmetadata", onLoaded);
          });
        }

        clearRefreshTimer();
        const refreshInMs = Math.max(playback.expiresInSeconds - REFRESH_MARGIN_SECONDS, 10) * 1000;
        refreshTimerRef.current = setTimeout(() => {
          loadLesson(lessonId, true);
        }, refreshInMs);
      } catch (err) {
        setPlaybackError(
          (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ||
            "No se pudo cargar el video. Intenta de nuevo."
        );
      } finally {
        setLoadingPlayback(false);
      }
    },
    [courseId, clearRefreshTimer]
  );

  useEffect(() => {
    if (!course || activeLessonId) return;
    const first = allLessons.find((l) => l.lesson.hasVideo);
    if (first) setActiveLessonId(first.lesson.id);
    // Solo nos interesa elegir la lección inicial cuando llega el curso; el
    // resto de dependencias (allLessons) se recalcula en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course]);

  useEffect(() => {
    if (!activeLessonId) return;
    loadLesson(activeLessonId, false);
    return () => clearRefreshTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLessonId]);

  const handleSelectLesson = (lessonId: string) => {
    if (lessonId === activeLessonId) return;
    setActiveLessonId(lessonId);
  };

  const { data: publicSettings } = usePublicSettings();
  const supportWhatsapp = publicSettings?.supportWhatsapp ?? "";

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-16">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (isError || !course) {
    const code = (error as { response?: { data?: { error?: { code?: string } } } })?.response?.data?.error?.code;
    const noAccess = code === "NO_COURSE_ACCESS";
    const waHref = `https://wa.me/${supportWhatsapp}?text=${encodeURIComponent(
      "Hola, no puedo entrar a uno de mis cursos en Muugo. ¿Me ayudan?"
    )}`;
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center text-red-500">
          <Lock className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-black text-neutral-900">
          {noAccess ? "No tienes acceso a este curso" : "No se pudo cargar este curso"}
        </h1>
        <p className="text-neutral-400 max-w-sm">
          {noAccess
            ? "Tu acceso venció, fue retirado o aún no comienza. Escríbenos por WhatsApp para renovarlo."
            : "Intenta de nuevo en unos minutos."}
        </p>
        {noAccess && (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-emerald-500 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs hover:scale-105 transition-transform"
          >
            <MessageCircle className="w-4 h-4" /> Escribir a Dismanet
          </a>
        )}
        <Link
          href="/mis-cursos"
          className="text-sm font-bold text-neutral-400 hover:text-neutral-600 inline-flex items-center gap-1 mt-2"
        >
          <ArrowLeft className="w-4 h-4" /> Volver a Mis cursos
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row flex-1">
      <div className="flex-1 flex flex-col p-4 sm:p-6 gap-4 min-w-0">
        <Link
          href="/mis-cursos"
          className="text-sm font-bold text-neutral-400 hover:text-neutral-600 inline-flex items-center gap-1 self-start"
        >
          <ArrowLeft className="w-4 h-4" /> Mis cursos
        </Link>
        <h1 className="text-xl sm:text-2xl font-black text-neutral-900">{course.title}</h1>

        <div className="relative bg-black rounded-2xl overflow-hidden aspect-video w-full">
          {activeLesson ? (
            <>
              {videoUrl && (
                <video
                  key={activeLessonId}
                  ref={videoRef}
                  src={videoUrl}
                  controls
                  controlsList="nodownload"
                  onContextMenu={(e) => e.preventDefault()}
                  className="w-full h-full"
                />
              )}
              {loadingPlayback && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <Loader2 className="w-8 h-8 animate-spin text-white/70" />
                </div>
              )}
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-white/50 text-sm font-medium text-center px-6">
              Este curso todavía no tiene lecciones disponibles.
            </div>
          )}
        </div>

        {playbackError && (
          <div className="bg-red-50 text-red-600 p-4 rounded-2xl flex items-start gap-2 text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>{playbackError}</p>
          </div>
        )}

        {activeLesson && (
          <div>
            <h2 className="font-black text-neutral-900">{activeLesson.title}</h2>
            {activeLesson.description && (
              <p className="text-neutral-500 text-sm font-medium mt-1">{activeLesson.description}</p>
            )}
          </div>
        )}
      </div>

      <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-neutral-100 bg-white p-4 sm:p-6 overflow-y-auto lg:max-h-screen">
        <h3 className="text-xs font-black text-neutral-400 uppercase tracking-widest mb-3">Contenido del curso</h3>
        <div className="space-y-5">
          {course.modules.map((module) => (
            <div key={module.id}>
              <p className="text-sm font-bold text-neutral-700 mb-2">{module.title}</p>
              <div className="space-y-1">
                {module.lessons.map((lesson) => {
                  const isActive = lesson.id === activeLessonId;
                  const disabled = !lesson.hasVideo;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleSelectLesson(lesson.id)}
                      className={`w-full flex items-center gap-2 text-left px-3 py-2.5 rounded-xl text-sm transition-colors ${
                        isActive
                          ? "bg-[#eb0028]/5 text-[#eb0028] font-bold"
                          : disabled
                          ? "text-neutral-300 cursor-not-allowed"
                          : "text-neutral-600 hover:bg-neutral-50"
                      }`}
                    >
                      {disabled ? (
                        <Lock className="w-4 h-4 shrink-0" />
                      ) : isActive ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <PlayCircle className="w-4 h-4 shrink-0 text-neutral-300" />
                      )}
                      <span className="flex-1 truncate">{lesson.title}</span>
                      {lesson.durationSeconds ? (
                        <span className="text-[10px] text-neutral-400 font-mono shrink-0">
                          {formatDuration(lesson.durationSeconds)}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
