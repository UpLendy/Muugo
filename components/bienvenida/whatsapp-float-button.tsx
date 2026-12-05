"use client";

import { MessageCircle } from "lucide-react";
import { usePublicSettings } from "@/hooks/use-public-settings";

function waHref(supportWhatsapp: string) {
  return `https://wa.me/${supportWhatsapp}?text=${encodeURIComponent(
    "Hola, tengo una pregunta sobre MUUGO."
  )}`;
}

export function WhatsAppFloatButton() {
  const { data: publicSettings } = usePublicSettings();
  const supportWhatsapp = publicSettings?.supportWhatsapp;

  if (!supportWhatsapp) return null;

  return (
    <a
      href={waHref(supportWhatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-[#25D366] hover:bg-[#1ebe5a] text-white font-bold text-sm pl-4 pr-5 py-3.5 rounded-full shadow-lg shadow-black/20 transition-colors"
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      WhatsApp
    </a>
  );
}

// Mismo dato que el botón flotante, en versión texto para el pie de página.
export function FooterWhatsAppContact() {
  const { data: publicSettings } = usePublicSettings();
  const supportWhatsapp = publicSettings?.supportWhatsapp;

  if (!supportWhatsapp) return null;

  return (
    <a
      href={waHref(supportWhatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 text-neutral-300 hover:text-white font-medium text-sm transition-colors"
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" />
      Escríbenos por WhatsApp
    </a>
  );
}
