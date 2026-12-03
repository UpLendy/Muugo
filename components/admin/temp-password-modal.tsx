"use client";

import React, { useState } from "react";
import { X, Copy, Check, MessageCircle, AlertTriangle } from "lucide-react";

export interface TempPasswordModalData {
  email: string;
  tempPassword: string;
  phoneNumber?: string | null;
}

export function TempPasswordModal({
  data,
  onClose,
}: {
  data: TempPasswordModalData;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const entryUrl = typeof window !== "undefined" ? `${window.location.origin}/login` : "";

  const message =
    `Hola, te creamos tu acceso a los cursos de Muugo.\n\n` +
    `Usuario: ${data.email}\n` +
    `Contraseña temporal: ${data.tempPassword}\n\n` +
    `Ingresa aquí: ${entryUrl}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(data.tempPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // noop: si el navegador bloquea el clipboard, el admin puede seleccionar el texto manualmente
    }
  };

  const whatsappPhone = data.phoneNumber ? data.phoneNumber.replace(/[^\d]/g, "") : "";
  const whatsappHref = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-neutral-100">
          <h3 className="text-lg font-black text-neutral-900">Cuenta creada</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-2xl p-3">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-700 font-medium">
              Esta contraseña temporal no se volverá a mostrar. Compártela ahora con el usuario.
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Usuario</span>
            <p className="text-sm font-bold text-neutral-800 font-mono">{data.email}</p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Contraseña temporal</span>
            <div className="flex items-center gap-2 bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3">
              <span className="flex-1 text-base font-mono font-bold text-neutral-800 tracking-wide">
                {data.tempPassword}
              </span>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-widest text-cyan-600 hover:text-cyan-700"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
          </div>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-emerald-100 hover:scale-105 transition-all"
          >
            <MessageCircle className="w-4 h-4" /> Enviar por WhatsApp
          </a>

          <button
            onClick={onClose}
            className="w-full text-[11px] font-bold text-neutral-400 uppercase tracking-widest py-2 hover:text-neutral-600"
          >
            Ya la compartí, cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
