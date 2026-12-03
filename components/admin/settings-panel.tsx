"use client";

import React, { useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { settingsService } from "@/services/settings.service";
import { usePublicSettings } from "@/hooks/use-public-settings";

function extractErrorMessage(err: unknown): string {
  const apiError = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error;
  return apiError?.message || "No se pudo guardar. Intenta de nuevo.";
}

export function SettingsPanel() {
  const { data: publicSettings, isLoading } = usePublicSettings();
  const queryClient = useQueryClient();

  const [whatsapp, setWhatsapp] = useState("");
  const [loadedWhatsapp, setLoadedWhatsapp] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Sincroniza el campo con el valor del servidor en cuanto llega o cambia,
  // sin efecto (ver "Adjusting state when a prop changes" en los docs de React).
  if (publicSettings?.supportWhatsapp !== loadedWhatsapp) {
    setLoadedWhatsapp(publicSettings?.supportWhatsapp);
    setWhatsapp(publicSettings?.supportWhatsapp ?? "");
  }

  const mutation = useMutation({
    mutationFn: () => settingsService.updateSetting("support_whatsapp", whatsapp.trim()),
    onSuccess: () => {
      setError(null);
      setSuccess(true);
      queryClient.invalidateQueries({ queryKey: ["publicSettings"] });
    },
    onError: (err) => {
      setSuccess(false);
      setError(extractErrorMessage(err));
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(false);
    mutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="p-20 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-300 mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-md">
      <form
        onSubmit={handleSave}
        className="bg-neutral-50 p-6 rounded-[2rem] border border-neutral-100 flex flex-col gap-4"
      >
        <div className="space-y-1">
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">
            WhatsApp de soporte
          </span>
          <input
            value={whatsapp}
            onChange={(e) => {
              setWhatsapp(e.target.value);
              setSuccess(false);
            }}
            placeholder="573001234567"
            className="w-full bg-white border border-neutral-200 rounded-xl px-4 py-2.5 text-xs font-bold text-neutral-700 placeholder:text-neutral-300 placeholder:font-normal outline-none focus:ring-2 focus:ring-cyan-100"
          />
          <p className="text-[11px] text-neutral-400 ml-1">
            Solo dígitos, con código de país y sin espacios ni símbolos (ej. 573001234567 para Colombia).
          </p>
        </div>

        {error && (
          <p className="text-xs font-bold text-red-500">{error}</p>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="bg-[#00d2ff] text-white px-8 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-cyan-100 hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Guardar"}
          </button>
          {success && (
            <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600">
              <CheckCircle2 className="w-4 h-4" /> Guardado
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
