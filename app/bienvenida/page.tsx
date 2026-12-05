import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  GraduationCap,
  LayoutGrid,
  MessageCircle,
  PlayCircle,
  Store,
} from "lucide-react";
import { WhatsAppFloatButton, FooterWhatsAppContact } from "@/components/bienvenida/whatsapp-float-button";

export const metadata: Metadata = {
  title: "MUUGO — Recargas, pines y cursos en un solo lugar",
  description:
    "MUUGO es la plataforma de Dismanet donde revendedores venden recargas, pines digitales, facturas y cursos y ganan comisión por cada venta, y clientes finales activan y estudian sus cursos desde cualquier dispositivo.",
  alternates: { canonical: "/bienvenida" },
  openGraph: {
    title: "MUUGO — Recargas, pines y cursos en un solo lugar",
    description:
      "Vende recargas, pines, facturas y cursos y gana comisión por cada venta, o activa tu curso y estudia desde cualquier dispositivo. Todo en MUUGO.",
    type: "website",
    url: "/bienvenida",
  },
};

// Sin cifras reales todavía: la sección queda escrita pero apagada hasta que
// haya números que mostrar. Los valores de abajo son solo de referencia visual.
const SHOW_STATS = false;
const STATS = [
  { value: "0", label: "Revendedores activos" }, // TODO: reemplazar con la cifra real
  { value: "0", label: "Ventas procesadas" }, // TODO: reemplazar con la cifra real
  { value: "0", label: "Cursos activados" }, // TODO: reemplazar con la cifra real
];

const BENEFICIOS = [
  {
    icono: LayoutGrid,
    titulo: "Todo en un solo lugar",
    descripcion: "Recargas, pines, facturas y cursos sin cambiar de plataforma.",
  },
  {
    icono: Store,
    titulo: "Ganancias por venta",
    descripcion: "Cada venta que hagas como revendedor te genera comisión.",
  },
  {
    icono: PlayCircle,
    titulo: "Cursos con acceso inmediato",
    descripcion: "Activa tu curso con tu código y empieza a estudiar al instante.",
  },
  {
    icono: MessageCircle,
    titulo: "Soporte por WhatsApp",
    descripcion: "Si tienes dudas, te respondemos rápido y directo por WhatsApp.",
  },
];

export default function BienvenidaPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="flex items-center justify-between px-6 sm:px-12 py-6 max-w-6xl mx-auto">
        <div className="relative h-10 w-32">
          <Image src="/logo-muugo.png" alt="MUUGO" fill sizes="128px" className="object-contain" priority />
        </div>
        <Link
          href="/login"
          className="text-sm font-bold text-neutral-600 hover:text-[#eb0028] transition-colors"
        >
          Iniciar sesión
        </Link>
      </header>

      <main>
        {/* Hero */}
        <section className="max-w-4xl mx-auto text-center px-6 py-16 sm:py-24">
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-tight">
            Dos formas de crecer con MUUGO.{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#eb0028] to-[#658cff]">
              Una sola plataforma.
            </span>
          </h1>
          <p className="mt-6 text-lg text-neutral-500 font-medium max-w-2xl mx-auto">
            Recargas, pines, facturas y cursos, todo desde un mismo lugar: para vender en tu
            negocio o para aprender a tu ritmo.
          </p>
          <p className="mt-10 text-sm font-black uppercase tracking-widest text-neutral-600">
            Elige cómo quieres empezar
          </p>
        </section>

        {/* Dos tarjetas: revendedor y cliente final */}
        <section className="max-w-5xl mx-auto px-6 pb-20">
          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            {/* Revendedor */}
            <div className="relative rounded-[2rem] border-2 border-[#eb0028]/15 bg-white hover:border-[#eb0028]/40 transition-colors shadow-sm">
              <Link
                href="/register"
                className="absolute inset-0 rounded-[2rem] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#eb0028]/30"
              >
                <span className="sr-only">Quiero ser revendedor</span>
              </Link>
              <div className="relative pointer-events-none p-8 sm:p-10 flex flex-col h-full">
                <div className="h-14 w-14 rounded-2xl bg-[#eb0028]/10 flex items-center justify-center">
                  <Store className="h-7 w-7 text-[#eb0028]" aria-hidden="true" />
                </div>
                <h2 className="mt-6 text-2xl font-black tracking-tight">
                  Gana más vendiendo en tu negocio
                </h2>
                <p className="mt-3 text-neutral-500 font-medium">
                  Vende recargas, pines, facturas y cursos de nuestro catálogo y gana comisión
                  por cada venta que hagas.
                </p>
                <span className="mt-8 inline-flex items-center justify-center gap-2 bg-[#eb0028] text-white font-black uppercase tracking-widest text-sm px-6 py-4 rounded-full w-full sm:w-auto">
                  Quiero ser revendedor
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>

            {/* Cliente final */}
            <div className="relative rounded-[2rem] border-2 border-[#658cff]/15 bg-white hover:border-[#658cff]/40 transition-colors shadow-sm">
              <Link
                href="/register?tipo=cliente"
                className="absolute inset-0 rounded-[2rem] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#658cff]/30"
              >
                <span className="sr-only">Activar mi curso</span>
              </Link>
              <div className="relative pointer-events-none p-8 sm:p-10 flex flex-col h-full">
                <div className="h-14 w-14 rounded-2xl bg-[#658cff]/10 flex items-center justify-center">
                  <GraduationCap className="h-7 w-7 text-[#658cff]" aria-hidden="true" />
                </div>
                <h2 className="mt-6 text-2xl font-black tracking-tight">Aprende con tus cursos</h2>
                <p className="mt-3 text-neutral-500 font-medium">
                  Activa tu curso con el código que te dieron y estudia desde cualquier
                  dispositivo, cuando quieras.
                </p>
                <span className="mt-8 inline-flex items-center justify-center gap-2 bg-[#3f5fd8] text-white font-black uppercase tracking-widest text-sm px-6 py-4 rounded-full w-full sm:w-auto">
                  Activar mi curso
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
                <Link
                  href="/login"
                  className="pointer-events-auto relative z-10 mt-4 text-xs font-bold text-neutral-600 hover:text-[#3f5fd8] transition-colors self-start"
                >
                  ¿Ya tienes cuenta? Inicia sesión
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ¿Qué es MUUGO? */}
        <section className="bg-neutral-50 py-20">
          <div className="max-w-5xl mx-auto px-6">
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl font-black tracking-tight">¿Qué es MUUGO?</h2>
              <p className="mt-4 text-neutral-500 font-medium">
                MUUGO es la plataforma de Dismanet para vender y aprender en un solo lugar:
                los revendedores ofrecen recargas, pines, facturas y cursos a sus clientes, y
                los clientes finales estudian sus cursos con acceso inmediato.
              </p>
            </div>
            <div className="mt-12 grid sm:grid-cols-2 gap-8">
              {BENEFICIOS.map(({ icono: Icono, titulo, descripcion }) => (
                <div key={titulo} className="flex gap-4">
                  <div className="h-12 w-12 flex-shrink-0 rounded-xl bg-white border border-neutral-100 flex items-center justify-center">
                    <Icono className="h-6 w-6 text-[#eb0028]" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-black text-base">{titulo}</h3>
                    <p className="mt-1 text-sm text-neutral-500 font-medium">{descripcion}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Cifras: oculta hasta tener números reales (SHOW_STATS) */}
        {SHOW_STATS && (
          <section className="py-20">
            <div className="max-w-5xl mx-auto px-6 grid sm:grid-cols-3 gap-10 text-center">
              {STATS.map(({ value, label }) => (
                <div key={label}>
                  <p className="text-4xl font-black text-[#eb0028]">{value}</p>
                  <p className="mt-2 text-sm font-bold text-neutral-500 uppercase tracking-widest">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-neutral-950 text-white">
        <div className="max-w-5xl mx-auto px-6 py-14 grid sm:grid-cols-2 gap-10">
          <div>
            <div className="relative h-10 w-32">
              <Image
                src="/logo-muugo-dark.jpeg"
                alt="MUUGO"
                fill
                sizes="128px"
                className="object-contain rounded-md"
              />
            </div>
            <p className="mt-4 text-neutral-400 font-medium max-w-xs">
              Recargas, pines, facturas y cursos: todo en un solo lugar, para vender o para
              aprender.
            </p>
            <div className="mt-4">
              <FooterWhatsAppContact />
            </div>
          </div>
          <nav className="flex flex-col sm:items-end gap-3 text-sm font-bold">
            <Link href="/login" className="text-neutral-300 hover:text-white transition-colors">
              Iniciar sesión
            </Link>
            <Link href="/register" className="text-neutral-300 hover:text-white transition-colors">
              Registro de revendedor
            </Link>
            <Link
              href="/register?tipo=cliente"
              className="text-neutral-300 hover:text-white transition-colors"
            >
              Activar curso
            </Link>
          </nav>
        </div>
        <div className="border-t border-white/10 px-6 py-6 text-center text-neutral-500 text-xs">
          © 2026 MUUGO. Todos los derechos reservados.
        </div>
      </footer>

      <WhatsAppFloatButton />
    </div>
  );
}
