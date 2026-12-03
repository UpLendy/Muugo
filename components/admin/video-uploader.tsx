"use client";

import React, { useRef, useState } from "react";
import { Upload, Loader2, CheckCircle2, XCircle, RotateCcw, Ban } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { coursesService } from "@/services/courses.service";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const PART_SIZE = 8 * 1024 * 1024; // 8MB — mínimo S3 es 5MB por parte (salvo la última)
const MAX_RETRIES_PER_PART = 3;

type PartStatus = "pending" | "uploading" | "done" | "error";

interface PartUiState {
  size: number;
  loaded: number;
  status: PartStatus;
}

interface UploadContext {
  key: string;
  uploadId: string;
  partNumbers: number[];
}

const uploadPartXhr = (url: string, blob: Blob, onProgress: (loaded: number) => void): Promise<string> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(xhr.getResponseHeader("ETag") || "");
      } else {
        reject(new Error(`HTTP ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error("Error de red subiendo la parte"));
    xhr.send(blob);
  });
};

export function VideoUploader({
  lessonId,
  hasVideo,
  onUploaded,
}: {
  lessonId: string;
  hasVideo: boolean;
  onUploaded: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<File | null>(null);
  const ctxRef = useRef<UploadContext | null>(null);
  const etagsRef = useRef<Map<number, string>>(new Map());

  const [parts, setParts] = useState<Record<number, PartUiState>>({});
  const [phase, setPhase] = useState<"idle" | "uploading" | "completing" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const setPartState = (partNumber: number, patch: Partial<PartUiState>) => {
    setParts((prev) => ({ ...prev, [partNumber]: { ...prev[partNumber], ...patch } }));
  };

  const uploadPartWithRetry = async (url: string, blob: Blob, partNumber: number): Promise<void> => {
    let lastErr: unknown;
    for (let attempt = 1; attempt <= MAX_RETRIES_PER_PART; attempt++) {
      try {
        setPartState(partNumber, { status: "uploading", loaded: 0 });
        const eTag = await uploadPartXhr(url, blob, (loaded) => setPartState(partNumber, { loaded }));
        etagsRef.current.set(partNumber, eTag);
        setPartState(partNumber, { status: "done", loaded: blob.size });
        return;
      } catch (err) {
        lastErr = err;
      }
    }
    setPartState(partNumber, { status: "error", loaded: 0 });
    throw lastErr instanceof Error ? lastErr : new Error(`No se pudo subir la parte ${partNumber}`);
  };

  const runUpload = async (partNumbersToUpload: number[]) => {
    const ctx = ctxRef.current;
    const file = fileRef.current;
    if (!ctx || !file) return;

    setPhase("uploading");
    setErrorMsg(null);

    try {
      const partsRes = await coursesService.getVideoUploadPartUrls(lessonId, ctx.key, ctx.uploadId, partNumbersToUpload);
      const urlByPart = new Map<number, string>(
        partsRes.data.map((p: { partNumber: number; url: string }) => [p.partNumber, p.url])
      );

      for (const partNumber of partNumbersToUpload) {
        const start = (partNumber - 1) * PART_SIZE;
        const end = Math.min(file.size, start + PART_SIZE);
        const blob = file.slice(start, end);
        const url = urlByPart.get(partNumber);
        if (!url) throw new Error(`No se recibió URL para la parte ${partNumber}`);
        await uploadPartWithRetry(url, blob, partNumber);
      }

      if (etagsRef.current.size < ctx.partNumbers.length) {
        setPhase("error");
        setErrorMsg("Algunas partes no se pudieron subir. Reintenta.");
        return;
      }

      setPhase("completing");
      const completedParts = ctx.partNumbers.map((partNumber) => ({
        partNumber,
        eTag: etagsRef.current.get(partNumber)!,
      }));
      await coursesService.completeVideoUpload(lessonId, ctx.key, ctx.uploadId, completedParts);
      setPhase("done");
      onUploaded();
    } catch (err) {
      setPhase("error");
      setErrorMsg(err instanceof Error ? err.message : "Error subiendo el video");
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    fileRef.current = file;
    etagsRef.current = new Map();
    setErrorMsg(null);

    const partCount = Math.max(1, Math.ceil(file.size / PART_SIZE));
    const partNumbers = Array.from({ length: partCount }, (_, i) => i + 1);
    const initialParts: Record<number, PartUiState> = {};
    partNumbers.forEach((n) => {
      const size = n < partCount ? PART_SIZE : file.size - PART_SIZE * (partCount - 1);
      initialParts[n] = { size, loaded: 0, status: "pending" };
    });
    setParts(initialParts);
    setPhase("uploading");

    try {
      const initRes = await coursesService.initiateVideoUpload(lessonId, {
        filename: file.name,
        contentType: file.type || "video/mp4",
        fileSizeBytes: file.size,
      });
      const { key, uploadId } = initRes.data;
      ctxRef.current = { key, uploadId, partNumbers };
      await runUpload(partNumbers);
    } catch (err) {
      setPhase("error");
      setErrorMsg(err instanceof Error ? err.message : "No se pudo iniciar la subida");
    }
  };

  const handleRetry = () => {
    const failed = Object.entries(parts)
      .filter(([, p]) => p.status === "error")
      .map(([n]) => Number(n));
    if (failed.length === 0) return;
    runUpload(failed);
  };

  const handleCancel = async () => {
    const ctx = ctxRef.current;
    if (ctx) {
      try {
        await coursesService.abortVideoUpload(lessonId, ctx.key, ctx.uploadId);
      } catch {
        // noop: si el abort falla, el admin puede reintentar subir de nuevo igual
      }
    }
    ctxRef.current = null;
    fileRef.current = null;
    etagsRef.current = new Map();
    setParts({});
    setPhase("idle");
    setErrorMsg(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const partList = Object.entries(parts).map(([n, p]) => ({ partNumber: Number(n), ...p }));
  const totalBytes = partList.reduce((sum, p) => sum + p.size, 0);
  const loadedBytes = partList.reduce((sum, p) => sum + p.loaded, 0);
  const progressPct = totalBytes > 0 ? Math.min(100, Math.round((loadedBytes / totalBytes) * 100)) : 0;
  const hasFailedParts = partList.some((p) => p.status === "error");

  if (phase === "idle") {
    return (
      <div className="flex items-center gap-2">
        {!hasVideo && (
          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-amber-600 bg-amber-50 border border-amber-100 px-2 py-1 rounded-full">
            Sin video
          </span>
        )}
        <label className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest px-3 py-2 rounded-full border border-cyan-200 text-cyan-600 bg-cyan-50 hover:bg-cyan-100 transition-colors cursor-pointer">
          <Upload className="w-3 h-3" />
          {hasVideo ? "Reemplazar video" : "Subir video"}
          <input ref={inputRef} type="file" accept="video/mp4" className="hidden" onChange={handleFileChange} />
        </label>
      </div>
    );
  }

  return (
    <div className="bg-neutral-50 border border-neutral-100 rounded-2xl p-4 space-y-3 min-w-[260px]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-neutral-600">{fileRef.current?.name}</span>
        {phase === "done" ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        ) : phase === "error" ? (
          <XCircle className="w-4 h-4 text-red-500" />
        ) : (
          <Loader2 className="w-4 h-4 text-cyan-500 animate-spin" />
        )}
      </div>

      <div className="w-full h-2 bg-neutral-200 rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            phase === "error" ? "bg-red-400" : phase === "done" ? "bg-emerald-400" : "bg-cyan-400"
          )}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
        <span>
          {phase === "completing"
            ? "Finalizando..."
            : phase === "done"
            ? "Video subido"
            : `${progressPct}% · ${partList.filter((p) => p.status === "done").length}/${partList.length} partes`}
        </span>
        {phase === "uploading" && (
          <button onClick={handleCancel} className="text-neutral-400 hover:text-red-500 inline-flex items-center gap-1">
            <Ban className="w-3 h-3" /> Cancelar
          </button>
        )}
      </div>

      {errorMsg && <p className="text-[11px] text-red-600">{errorMsg}</p>}

      <div className="flex items-center gap-2">
        {hasFailedParts && phase === "error" && (
          <button
            onClick={handleRetry}
            className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border border-amber-200 text-amber-600 bg-amber-50 hover:bg-amber-100 transition-colors"
          >
            <RotateCcw className="w-3 h-3" /> Reintentar partes fallidas
          </button>
        )}
        {phase === "done" && (
          <button
            onClick={handleCancel}
            className="text-[11px] font-bold text-neutral-400 uppercase tracking-widest hover:text-neutral-600"
          >
            Subir otro video
          </button>
        )}
        {phase === "error" && !hasFailedParts && (
          <button
            onClick={handleCancel}
            className="text-[11px] font-bold text-neutral-400 uppercase tracking-widest hover:text-neutral-600"
          >
            Reintentar desde cero
          </button>
        )}
      </div>
    </div>
  );
}
