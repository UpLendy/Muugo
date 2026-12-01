"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Ticket,
  Smartphone,
  ShieldCheck,
  Dices,
  FileText,
  Wallet,
  Building2,
  Send,
  HandCoins,
  ChevronLeft,
  Info,
  Loader2,
  Box,
  X,
  Zap,
  Check,
  CheckCircle2,
  Copy
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { catalogService } from "@/services/catalog.service";
import { sellService } from "@/services/sell.service";
import { useAuthStore } from "@/store/auth-store";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Refácil no expone el código de entrega (PIN/voucher) en un campo simple — viene en
// `sale.extra` codificado en base64, y se repite dentro de `billData.fields` como
// `{ label: "Pin", value: "<base64>" }`. Misma lógica que sell-pin-notification.email.ts
// en el backend, para que el vendedor vea el mismo código que se le manda por correo al cliente.
function decodeIfBase64(value: string): string {
  if (!/^[A-Za-z0-9+/]+=*$/.test(value) || value.length % 4 !== 0) return value;
  try {
    const decoded = atob(value);
    return /^[\x20-\x7E]+$/.test(decoded) ? decoded : value;
  } catch {
    return value;
  }
}

function findDeliveryCode(deliveryData: Record<string, any>): string | null {
  const sale = deliveryData?.sale;
  if (typeof sale?.extra === "string" && sale.extra) return decodeIfBase64(sale.extra);

  const fields = deliveryData?.billData?.fields as Array<{ label?: string; value?: unknown }> | undefined;
  const pinField = fields?.find((f) => typeof f.label === "string" && /^pin$/i.test(f.label.trim()));
  if (pinField && (typeof pinField.value === "string" || typeof pinField.value === "number")) {
    return decodeIfBase64(String(pinField.value));
  }
  return null;
}

// Estilos cíclicos para las categorías (fallback)
const CATEGORY_STYLES = [
  { icon: Ticket,     bg: 'bg-[#e0f8f5]', text: 'text-[#00c9cc]' },
  { icon: Box,        bg: 'bg-[#f4e6ff]', text: 'text-[#b946f0]' },
  { icon: Smartphone, bg: 'bg-[#e0ffe7]', text: 'text-[#50e386]' },
  { icon: ShieldCheck,bg: 'bg-[#dfc4ff]', text: 'text-[#a16af5]' },
  { icon: Dices,      bg: 'bg-[#cceaff]', text: 'text-[#489fff]' },
  { icon: FileText,   bg: 'bg-[#f5edff]', text: 'text-[#b080ff]' },
  { icon: Send,       bg: 'bg-[#f0f0f0]', text: 'text-[#888888]' },
  { icon: Building2,  bg: 'bg-[#e0ffef]', text: 'text-[#47db95]' },
  { icon: Wallet,     bg: 'bg-[#e2d5ff]', text: 'text-[#9b70ff]' },
  { icon: HandCoins,  bg: 'bg-[#d6faff]', text: 'text-[#39dbff]' },
  { icon: Zap,        bg: 'bg-[#fff4e0]', text: 'text-[#f0a500]' },
];

// Grupos padre: agrupan múltiples categoryIds bajo una sola tarjeta visual
const PARENT_GROUPS = [
  {
    id: 'recargas',
    name: 'Recargas',
    icon: Smartphone,
    bg: 'bg-[#e0ffe7]',
    text: 'text-[#1db954]',
    categoryIds: [2],
  },
  {
    id: 'recargas-billeteras',
    name: 'Recargas a billeteras',
    icon: Wallet,
    bg: 'bg-[#e2d5ff]',
    text: 'text-[#9b70ff]',
    // Dale, Daviplata, Movii, Nequi y Taxia: no son operadores telefónicos, son apps/billeteras
    // digitales. Antes estaban mezcladas con la categoría 2 (telefonía) bajo "Recargas".
    categoryIds: [78],
  },
  {
    id: 'pines',
    name: 'Pines y Gift Cards',
    icon: Ticket,
    bg: 'bg-[#e0f8f5]',
    text: 'text-[#00c9cc]',
    categoryIds: [83, 84, 85, 86, 87, 88, 90, 91, 93, 94, 103, 105, 106, 107, 119, 178, 187, 197, 202, 203],
  },
  {
    id: 'suerte',
    name: 'Suerte y azar',
    icon: Dices,
    bg: 'bg-[#cceaff]',
    text: 'text-[#489fff]',
    categoryIds: [100, 62],
  },
  {
    id: 'billeteras',
    name: 'Billeteras',
    icon: Wallet,
    bg: 'bg-[#e2d5ff]',
    text: 'text-[#9b70ff]',
    categoryIds: [65, 79, 176, 177],
  },
  {
    id: 'enviar',
    name: 'Enviar y recibir dinero',
    icon: Send,
    bg: 'bg-[#f0f0f0]',
    text: 'text-[#888888]',
    categoryIds: [64, 194, 195],
  },
  {
    id: 'seguros',
    name: 'Seguros y SOAT',
    icon: ShieldCheck,
    bg: 'bg-[#dfc4ff]',
    text: 'text-[#a16af5]',
    categoryIds: [76],
  },
  {
    id: 'servicios',
    name: 'Servicios',
    icon: Zap,
    bg: 'bg-[#fff4e0]',
    text: 'text-[#f0a500]',
    categoryIds: [95, 99, 152],
  },
  {
    id: 'paquetes',
    name: 'Paquetes',
    icon: Box,
    bg: 'bg-[#ffe0ec]',
    text: 'text-[#ff4d94]',
    // Raíz "Paquetes" (3) + todo su árbol de subcategorías (operador → tipo de paquete,
    // p.ej. "Paquetes Movistar" → "Minutos"), donde realmente cuelgan los productos.
    categoryIds: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25, 30, 31, 32, 33, 34, 35, 36, 39, 40, 41, 42, 43, 44, 48, 57, 58, 66, 67, 68, 69, 72, 108, 109, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 168, 169, 170, 171, 172, 179, 180, 196],
  },
] as const;

type ParentGroup = typeof PARENT_GROUPS[number];

// 'billeteras', 'recargas-billeteras', 'enviar' y 'seguros' se ocultan: no están certificados con Refácil todavía.
const UNCERTIFIED_GROUP_IDS = new Set(['billeteras', 'recargas-billeteras', 'enviar', 'seguros']);

// Extrae el nombre de la marca desde imageUrl (e.g. "freefire.png" -> "FreeFire")
function brandNameFromImageUrl(imageUrl: string | null): string {
  if (!imageUrl) return 'Otro';
  return imageUrl
    .replace('.png', '')
    .replace(/_/g, ' ')
    .replace(/-/g, ' ')
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

// Logos curados manualmente (public/brands/) para las marcas de mayor volumen,
// ya que el CDN de imágenes de Refácil (cdn.refacil.com.co) no resuelve.
const BRAND_LOGOS: Record<string, string> = {
  'claro.png': '/brands/claro.svg',
  'virgin.png': '/brands/virgin.svg',
  'movistar.png': '/brands/movistar.svg',
  'wom.png': '/brands/wom.svg',
  'kalley.png': '/brands/kalley.jpg',
  'tigo.png': '/brands/tigo.svg',
  'wings.png': '/brands/wings.png',
  'xbox.png': '/brands/xbox.svg',
  'playstation.png': '/brands/playstation.svg',
  'etb.png': '/brands/etb.svg',
  'disney.png': '/brands/disney.svg',
  'exito.png': '/brands/exito.svg',
  'office.png': '/brands/office.svg',
  'pse.png': '/brands/pse.png',
  'netflix.png': '/brands/netflix.svg',
  'freefire.png': '/brands/freefire.svg',
  'spotify.png': '/brands/spotify.png',
  'crunchyroll.png': '/brands/crunchyroll.png',
  'tinder.png': '/brands/tinder.svg',
  'bancolombia.png': '/brands/bancolombia.svg',
  'directvgo.png': '/brands/directvgo.svg',
  'daviplata.png': '/brands/daviplata.png',
  'roblox.png': '/brands/roblox.svg',
  'mcafee.png': '/brands/mcafee.svg',
  'nequi.png': '/brands/nequi.svg',

  // Recargas (operadores móviles virtuales colombianos)
  'comunicamos.png': '/brands/comunicamos.png',
  'directv.png': '/brands/directv-prepago.svg',
  'flash.png': '/brands/flashmobile.png',
  'iyo.png': '/brands/iyo.png',
  'sip.png': '/brands/sipmobile.png',
  'unicorn.png': '/brands/unicornmobile.png',
  'pillofon.png': '/brands/pillofon.png',
  // "pyoin" es un alias interno de catálogo de Refácil para paquetes de iYo Móvil
  // (nombres de producto "IYO GOLD...", "IYOVOZ..."), no una marca aparte.
  'pyoin.png': '/brands/iyo.png',
  // Mismas marcas de arriba, reusadas para sus paquetes.
  'paquete claro.png': '/brands/claro.svg',
  'paquete movistar.png': '/brands/movistar.svg',
  'paquete unicorn.png': '/brands/unicornmobile.png',

  // Pines y Gift Cards
  'deezer.png': '/brands/deezer.svg',
  'imvu.png': '/brands/imvu.png',
  'laOfrenda.png': '/brands/laofrenda.png',
  'primeVideo.png': '/brands/primevideo.svg',
  'rixty.png': '/brands/rixty.png',
  'vix_premium.png': '/brands/vix.svg',
  'wins.png': '/brands/winsports.svg',

  // Servicios
  'datacredito.png': '/brands/datacredito.png',
  'epm.png': '/brands/epm.svg',
  'essa.png': '/brands/essa.svg',
  'keo.png': '/brands/keo.png',
  'sistecredito.png': '/brands/sistecredito.png',

  // Suerte y azar
  'betplay.png': '/brands/betplay.png',
  'betsson.png': '/brands/betsson.svg',
  'bingo.png': '/brands/tiobingo.jpg',
  'bwin.png': '/brands/bwin.svg',
  'luckia.png': '/brands/luckia.svg',
  'rushbet.png': '/brands/rushbet.png',
  'sportium.png': '/brands/sportium.png',
  'yajuego.png': '/brands/yajuego.png',
};

// Construye la URL de la imagen del producto: preferimos nuestro logo local
// curado, y si no tenemos uno para esa marca caemos al CDN de Refácil (que
// hoy no resuelve, pero el <img onError> ya cubre ese caso con iniciales).
function productImageUrl(imageUrl: string): string {
  const decoded = decodeURIComponent(imageUrl);
  return BRAND_LOGOS[decoded] ?? `https://cdn.refacil.com.co/img/${imageUrl}`;
}


export function VenderContent() {
  const user = useAuthStore(state => state.user);
  const queryClient = useQueryClient();

  // -- ESTADOS --
  const [view, setView] = useState<'categories' | 'checkout' | 'success'>('categories');
  const [lastSale, setLastSale] = useState<{ product: any; sell: any } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  // Paso dentro del modal: 'brands' | 'products'
  const [modalStep, setModalStep] = useState<'brands' | 'products'>('brands');
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [activeBrandKey, setActiveBrandKey] = useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [document, setDocument] = useState('');
  const [customAmount, setCustomAmount] = useState('');
  const [reference, setReference] = useState('');
  const [queryHash, setQueryHash] = useState<string | null>(null);
  const [queryResult, setQueryResult] = useState<Record<string, unknown> | null>(null);
  const [pinStep, setPinStep] = useState<'consulta' | 'pago'>('consulta');
  const [pinCopied, setPinCopied] = useState(false);
  // Plan requerido por Refácil para la venta de facturas (EPM): AP = con alumbrado público, SP = sin él.
  const [plan, setPlan] = useState<'AP' | 'SP'>('AP');

  // Categorías de apuestas (Suerte y azar): Refácil solo requiere { cellphone, document }
  const BETTING_CATEGORY_IDS = new Set([100, 62]);
  const isBetting = !!selectedProduct && BETTING_CATEGORY_IDS.has(selectedProduct.categoryId);

  // Certificación Refácil (2026-08-03): Recargas y Paquetes solo llevan { cellphone } (sin email,
  // numero/accountId/phoneNumber ni moveTmpBalance/webhook, estos últimos ya excluidos en el backend).
  // Pines sí necesita el email (no lo tocaron en certificación).
  const RECARGAS_CATEGORY_IDS = new Set(PARENT_GROUPS.find(g => g.id === 'recargas')!.categoryIds);
  const RECARGAS_BILLETERAS_CATEGORY_IDS = new Set(PARENT_GROUPS.find(g => g.id === 'recargas-billeteras')!.categoryIds);
  const PINES_CATEGORY_IDS = new Set(PARENT_GROUPS.find(g => g.id === 'pines')!.categoryIds);
  const PAQUETES_CATEGORY_IDS = new Set(PARENT_GROUPS.find(g => g.id === 'paquetes')!.categoryIds);
  const isRecargas = !!selectedProduct && RECARGAS_CATEGORY_IDS.has(selectedProduct.categoryId);
  const isRecargaBilletera = !!selectedProduct && RECARGAS_BILLETERAS_CATEGORY_IDS.has(selectedProduct.categoryId);
  const isPines = !!selectedProduct && PINES_CATEGORY_IDS.has(selectedProduct.categoryId);
  const isPaquetes = !!selectedProduct && PAQUETES_CATEGORY_IDS.has(selectedProduct.categoryId);
  // Ni Recargas, Recargas a billeteras ni Paquetes piden email (misma certificación de Refácil).
  const isCellphoneOnly = isRecargas || isRecargaBilletera || isPaquetes;

  // Categorías de "Servicios" (facturas/PIN: DataCrédito, Energía prepago, Refácil Credit):
  // manejan el flujo típico de una pasarela de pago de facturas — primero se consulta la
  // referencia contra /sells/query, y solo con esa consulta validada se pasa a la vista de pago.
  const QUERY_REQUIRED_CATEGORY_IDS = new Set([95, 99, 152]);
  const isPinQuery = !!selectedProduct && QUERY_REQUIRED_CATEGORY_IDS.has(selectedProduct.categoryId);
  // Energía prepago (EPM/ESSA): Refácil exige el campo "plan" (alumbrado público) en la venta.
  // DataCrédito y Refácil Credit no tienen ese concepto, así que se limita a esta categoría.
  const isEnergyBill = !!selectedProduct && selectedProduct.categoryId === 99;

  // El monto de estas categorías no lo escribe el usuario: lo devuelve Refácil en /sells/query.
  const resolveQueryAmount = (data: Record<string, unknown> | null): number | undefined => {
    if (!data) return undefined;
    const raw = (data as any).amount ?? (data as any).montoTotal ?? (data as any).total ?? (data as any).value;
    const num = typeof raw === 'string' ? parseFloat(raw) : typeof raw === 'number' ? raw : undefined;
    return num !== undefined && !isNaN(num) ? num : undefined;
  };

  // -- QUERIES --
  const { data: allProductsData, isLoading: isLoadingProducts } = useQuery({
    queryKey: ['catalogAllProducts'],
    queryFn: () => catalogService.getProducts({ limit: 1000 }),
    staleTime: 5 * 60 * 1000,
  });

  // "Pagos Por WhatsApp" (pay-with-whatsapp.svg) queda mal categorizado dentro de Paquetes
  // (categoryId 196, junto a combos de datos de Tigo). Ese medio de cobro ya vive en Cargar/Cobrar.
  const allProducts: any[] = (allProductsData?.data || []).filter(
    (p: any) => p.imageUrl !== 'pay-with-whatsapp.svg'
  );

  // Grupo padre activo
  const activeGroup = PARENT_GROUPS.find(g => g.id === activeGroupId) ?? null;

  // Productos del grupo activo (todos sus categoryIds)
  const categoryProducts = useMemo(() => {
    if (!activeGroup) return [];
    const ids = new Set(activeGroup.categoryIds);
    return allProducts.filter(p => ids.has(p.categoryId));
  }, [allProducts, activeGroup]);

  // Grupos con al menos 1 producto (para no mostrar grupos vacíos)
  const activeGroups = useMemo(() => {
    return PARENT_GROUPS.filter(g => {
      if (UNCERTIFIED_GROUP_IDS.has(g.id)) return false;
      const ids = new Set(g.categoryIds);
      return allProducts.some(p => ids.has(p.categoryId));
    }).map(g => ({
      ...g,
      count: allProducts.filter(p => (g.categoryIds as readonly number[]).includes(p.categoryId)).length,
    }));
  }, [allProducts]);



  // Marcas únicas dentro de la categoría (agrupadas por imageUrl)
  const brandsInCategory = useMemo(() => {
    const map = new Map<string, { key: string; name: string; imageUrl: string; productCount: number; hasVariableAmount: boolean }>();
    categoryProducts.forEach(p => {
      // Productos sin imageUrl se agrupan bajo una key genérica
      const key = p.imageUrl || 'generic';
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: brandNameFromImageUrl(p.imageUrl),
          imageUrl: key,
          productCount: 0,
          hasVariableAmount: false,
        });
      }
      const brand = map.get(key)!;
      brand.productCount++;
      if (p.amount === null) brand.hasVariableAmount = true;
    });
    return Array.from(map.values());
  }, [categoryProducts]);

  // Productos de la marca activa
  const brandProducts = useMemo(() => {
    if (!activeBrandKey) return [];
    return categoryProducts.filter(p => p.imageUrl === activeBrandKey);
  }, [categoryProducts, activeBrandKey]);

  const { data: sellsData, isLoading: isLoadingSells } = useQuery({
    queryKey: ['sells', user?.id],
    queryFn: () => sellService.list({ limit: 5 }),
    enabled: !!user?.id,
  });

  const sells = Array.isArray(sellsData) ? sellsData : (sellsData?.items || sellsData?.data || []);

  // -- MUTACIÓN DE VENTA --
  const saleMutation = useMutation({
    mutationFn: async () => {
      if (!selectedProduct) throw new Error("Debes seleccionar un producto");
      if (!user?.id) throw new Error("Usuario no encontrado");

      if (isPinQuery && !queryHash) throw new Error("Primero debes consultar la referencia");

      // Resolver monto (en PESOS COP para POST /sells)
      let finalAmount = undefined;
      if (selectedProduct.amount === null) {
        const typedAmount = parseInt(customAmount.replace(/\D/g, ''), 10);
        if (isPinQuery) {
          // Preferimos el monto que devuelve Refácil en la consulta; si la respuesta no lo
          // trae, caemos al monto que el usuario ingresó y con el que se hizo la consulta.
          finalAmount = resolveQueryAmount(queryResult) ?? (!isNaN(typedAmount) && typedAmount > 0 ? typedAmount : undefined);
          if (finalAmount === undefined) throw new Error("No se pudo determinar el monto a pagar desde la consulta");
          if (finalAmount < 10000) throw new Error("El monto mínimo para este servicio es $10.000 COP");
        } else {
          finalAmount = typedAmount;
          if (isNaN(finalAmount) || finalAmount <= 0) throw new Error("Monto inválido");
        }
      }

      // Ejecutar venta directa contra el saldo del vendedor
      const sellRes = await sellService.execute({
        refacilProductId: selectedProduct.id,
        amount: finalAmount,
        // Refácil Commerce suele requerir 'numero' para recargas o 'accountId' para pines/facturas.
        // Agregamos 'cellphone' porque las credenciales de QA de Refácil lo piden de esta forma.
        // Para apuestas (Suerte y azar), Refácil solo espera { cellphone, document }.
        // Para flujos PIN/factura (Energía prepago), se envía { cellphone, reference, plan } y el
        // hash devuelto por la consulta previa a /sells/query (el backend lo mete en data.hashEchoData).
        sellData: isBetting
          ? { cellphone: phone, document }
          : isPinQuery
          ? (isEnergyBill ? { cellphone: phone, reference, plan } : { cellphone: phone, reference })
          : isCellphoneOnly
          ? { cellphone: phone }
          : isPines
          ? { cellphone: phone, email: email || undefined }
          : {
              numero: phone,
              accountId: phone,
              phoneNumber: phone,
              cellphone: phone,
              email: email || undefined
            },
        hash: isPinQuery ? (queryHash ?? undefined) : undefined,
      });

      return sellRes.data;
    },
    onSuccess: (sell: any) => {
      queryClient.invalidateQueries({ queryKey: ['sells'] });
      queryClient.invalidateQueries({ queryKey: ['sellerBalance'] });
      if (sell?.status === 'failed') {
        alert(`La venta no se pudo completar: ${sell?.errorMessage || 'Refácil rechazó la transacción'}`);
        setView('categories');
      } else if (sell?.status === 'completed') {
        setLastSale({ product: selectedProduct, sell });
        setView('success');
      } else {
        alert("Venta enviada, está en proceso de confirmación. Revisa el estado en tu historial de ventas.");
        setView('categories');
      }
      setPhone("");
      setEmail("");
      setDocument("");
      setCustomAmount("");
      setReference("");
      setQueryHash(null);
      setQueryResult(null);
      setPinStep('consulta');
      setPlan('AP');
      setSelectedProduct(null);
    },
    onError: (error: any) => {
      console.error(error);
      if (error?.response?.data?.error?.code === 'SELLER_NOT_ALLOWED') {
        alert("No tienes permiso para vender este producto. Solicítalo desde la sección Permisos.");
        setView('categories');
        return;
      }
      alert(`Error: ${error?.response?.data?.error?.message || error?.message || "No se pudo procesar la venta"}`);
    },
  });

  // -- MUTACIÓN DE CONSULTA PREVIA (vista "Consultar" del flujo de facturas/Servicios) --
  const queryMutation = useMutation({
    mutationFn: async () => {
      if (!selectedProduct) throw new Error("Debes seleccionar un producto");
      if (!phone) throw new Error("Debes ingresar el celular de entrega");
      if (!reference) throw new Error("Debes ingresar la referencia");

      // Refácil exige 'amount' > 0 en /product/query (un 0 lo rechaza como parámetro
      // faltante, errorCode 062). Si el producto tiene precio fijo lo enviamos directo;
      // si es de monto variable (p.ej. Energía prepago EPM/ESSA), el usuario debe indicarlo.
      let amountToQuery: number;
      if (selectedProduct.amount !== null) {
        amountToQuery = selectedProduct.amount / 100;
      } else {
        amountToQuery = parseInt(customAmount.replace(/\D/g, ''), 10);
        if (isNaN(amountToQuery) || amountToQuery <= 0) throw new Error("Debes ingresar el valor a recargar");
        if (amountToQuery < 10000) throw new Error("El monto mínimo para este servicio es $10.000 COP");
      }

      const res = await sellService.query({
        refacilProductId: selectedProduct.id,
        cellphone: phone,
        amount: amountToQuery,
        reference,
      });
      // La respuesta de Refácil viene como { statusCode, message, date, payload: {...} };
      // el hash/hashEchoData y demás datos de la factura están dentro de "payload", no en la raíz.
      const body = (res?.data ?? {}) as Record<string, unknown>;
      const payload = (body.payload ?? body) as Record<string, unknown>;
      const hash = (payload.hashEchoData ?? payload.hash) as string | undefined;
      if (!hash) throw new Error("Refácil no devolvió un hash válido para esta referencia");
      return { hash, data: payload };
    },
    onSuccess: ({ hash, data }: { hash: string; data: Record<string, unknown> }) => {
      setQueryHash(hash);
      setQueryResult(data);
      setPinStep('pago');
    },
    onError: (error: any) => {
      setQueryHash(null);
      setQueryResult(null);
      alert(`Error al consultar: ${error?.response?.data?.error?.message || error?.message || "No se pudo consultar la referencia"}`);
    },
  });

  const volverAConsultar = () => {
    setQueryHash(null);
    setQueryResult(null);
    setPinStep('consulta');
  };

  // -- HANDLERS --
  const openGroupModal = (groupId: string) => {
    setActiveGroupId(groupId);
    setActiveBrandKey(null);
    setModalStep('brands');
    setIsModalOpen(true);
  };

  const selectBrand = (brandKey: string) => {
    setActiveBrandKey(brandKey);
    setModalStep('products');
  };

  const selectProduct = (product: any) => {
    setSelectedProduct(product);
    setIsModalOpen(false);
    setView('checkout');
    setPhone('');
    setEmail('');
    setDocument('');
    setCustomAmount('');
    setReference('');
    setQueryHash(null);
    setQueryResult(null);
    setPinStep('consulta');
    setPlan('AP');
  };

  const goBackToCategories = () => {
    setView('categories');
    setSelectedProduct(null);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQueryHash(null);
    setQueryResult(null);
    setPinStep('consulta');
    const value = e.target.value.replace(/\D/g, '');
    if (!value) { setCustomAmount(''); return; }
    setCustomAmount(new Intl.NumberFormat('es-CO').format(parseInt(value, 10)));
  };

  const activeBrand = brandsInCategory.find(b => b.key === activeBrandKey);

  return (
    <div className="flex flex-1 gap-8 p-8 overflow-hidden relative">

      {/* -----------------------------------------------------------
          LEFT SIDE: MAIN CONTENT
      ----------------------------------------------------------- */}
      <div className="flex-[2] flex flex-col h-full overflow-y-auto pr-4 custom-scrollbar">

        {view === 'categories' ? (
          /* VISTA 1: GRILLA DE CATEGORÍAS */
          <>
            <div className="flex items-center gap-2 mb-10">
              <h2 className="text-3xl font-black text-neutral-800 tracking-tight">Vender</h2>
              <div className="bg-[#b946f0] text-white rounded-full p-1 cursor-pointer hover:bg-opacity-90">
                <Info className="w-3 h-3" />
              </div>
            </div>

            {isLoadingProducts ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="w-8 h-8 text-[#00c9cc] animate-spin" />
              </div>
            ) : activeGroups.length === 0 ? (
              <div className="text-center py-20 text-neutral-500 max-w-md mx-auto">
                <ShieldCheck className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
                <p className="mb-4">
                  Todavía no tienes productos habilitados para vender. Solicita acceso al catálogo que necesitas.
                </p>
                <Link
                  href="/permisos"
                  className="inline-flex items-center gap-2 bg-[#eb0028] text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs hover:scale-105 transition-all"
                >
                  Solicitar activación
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-6 w-full max-w-3xl pb-20">
                {activeGroups.map((group) => {
                  const Icon = group.icon;
                  return (
                    <button
                      key={group.id}
                      onClick={() => openGroupModal(group.id)}
                      className={cn(
                        "group relative flex flex-col items-center justify-center gap-3 p-8 rounded-2xl transition-all duration-300 hover:shadow-md hover:-translate-y-1 cursor-pointer",
                        group.bg
                      )}
                    >
                      <Icon className={cn("w-8 h-8", group.text)} />
                      <span className={cn("font-bold text-sm text-center leading-tight", group.text)}>
                        {group.name}
                      </span>
                      <span className={cn("text-[10px] font-bold opacity-60", group.text)}>
                        {group.count} producto{group.count !== 1 ? 's' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : view === 'checkout' ? (
          /* VISTA 2: CHECKOUT */
          <div className="flex flex-col h-full pb-20">
            <div className="flex items-center mb-6">
              <button
                onClick={goBackToCategories}
                className="flex items-center gap-2 text-neutral-600 hover:text-neutral-900 font-bold"
              >
                <ChevronLeft className="w-5 h-5" />
                Catálogo
              </button>
            </div>

            <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-neutral-100 flex-1">

              {/* Product Header */}
              <div className="mb-10 flex items-center gap-4 p-4 border border-[#00c9cc]/20 bg-[#00c9cc]/5 rounded-2xl">
                <div className="w-14 h-14 rounded-xl bg-white border border-neutral-100 shadow-sm flex items-center justify-center overflow-hidden flex-shrink-0">
                  <img
                    src={productImageUrl(selectedProduct.imageUrl)}
                    alt={selectedProduct.name}
                    className="w-12 h-12 object-contain"
                    onError={e => {
                      const el = e.target as HTMLImageElement;
                      el.style.display = 'none';
                      el.parentElement!.innerHTML = `<span class="text-lg font-black text-neutral-400">${selectedProduct.name.charAt(0)}</span>`;
                    }}
                  />
                </div>
                <div>
                  <h3 className="font-black text-lg text-neutral-800 leading-tight">{selectedProduct.name}</h3>
                  <div className="mt-1 flex items-center gap-2 flex-wrap">
                    {selectedProduct.amount ? (
                      <span className="font-bold text-[#00c9cc] text-sm">${(selectedProduct.amount / 100).toLocaleString('es-CO')} COP</span>
                    ) : (
                      <span className="bg-neutral-200 text-neutral-600 px-2 py-0.5 rounded text-xs font-bold uppercase">Monto Variable</span>
                    )}
                    {selectedProduct.commissionRate && (
                      <span className="bg-green-50 text-green-600 px-2 py-0.5 rounded-full text-[10px] font-bold border border-green-100">
                        Comisión: {selectedProduct.commissionType === 'percent' ? `${selectedProduct.commissionRate}%` : `$${(selectedProduct.commissionRate / 100).toLocaleString()}`}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {isPinQuery && pinStep === 'pago' ? (
                /* --- VISTA DE PAGO (post-consulta, categorías de Servicios) --- */
                <>
                  <div className="max-w-lg space-y-5">
                    <div className="rounded-xl border border-[#00c9cc]/20 bg-[#00c9cc]/5 p-5">
                      <p className="text-xs font-bold text-[#00a3a6] uppercase mb-3 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Referencia validada por Refácil
                      </p>
                      <dl className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <dt className="text-neutral-500">Referencia</dt>
                          <dd className="font-bold text-neutral-800">{reference}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-neutral-500">Celular de entrega</dt>
                          <dd className="font-bold text-neutral-800">{phone}</dd>
                        </div>
                        {(() => {
                          const typedAmount = parseInt(customAmount.replace(/\D/g, ''), 10);
                          const amt = resolveQueryAmount(queryResult) ?? (!isNaN(typedAmount) && typedAmount > 0 ? typedAmount : undefined);
                          return amt !== undefined ? (
                            <div className="flex justify-between">
                              <dt className="text-neutral-500">Valor a pagar</dt>
                              <dd className="font-bold text-neutral-800">${amt.toLocaleString('es-CO')} COP</dd>
                            </div>
                          ) : null;
                        })()}
                        {typeof (queryResult?.Customer as any)?.name === 'string' && (
                          <div className="flex justify-between">
                            <dt className="text-neutral-500">Cliente</dt>
                            <dd className="font-bold text-neutral-800">{String((queryResult!.Customer as any).name)}</dd>
                          </div>
                        )}
                        {typeof (queryResult?.Customer as any)?.docNumber === 'string' && (
                          <div className="flex justify-between">
                            <dt className="text-neutral-500">Documento</dt>
                            <dd className="font-bold text-neutral-800">{String((queryResult!.Customer as any).docNumber)}</dd>
                          </div>
                        )}
                        {queryResult && Object.entries(queryResult)
                          .filter(([key, value]) =>
                            !['hash', 'hashEchoData', 'amount', 'montoTotal', 'total', 'value', 'Customer'].includes(key) &&
                            (typeof value === 'string' || typeof value === 'number'))
                          .map(([key, value]) => (
                            <div key={key} className="flex justify-between">
                              <dt className="text-neutral-500 capitalize">{key}</dt>
                              <dd className="font-bold text-neutral-800">{String(value)}</dd>
                            </div>
                          ))}
                      </dl>
                    </div>

                    {isEnergyBill && (
                      <div>
                        <label className="block text-sm text-neutral-500 mb-2 font-medium">Tipo de plan *</label>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => setPlan('AP')}
                            className={`flex-1 px-4 py-3 rounded-xl text-sm font-bold border transition-all ${plan === 'AP' ? 'bg-[#00c9cc] text-white border-[#00c9cc]' : 'bg-white text-neutral-500 border-neutral-200'}`}
                          >
                            Con alumbrado público
                          </button>
                          <button
                            type="button"
                            onClick={() => setPlan('SP')}
                            className={`flex-1 px-4 py-3 rounded-xl text-sm font-bold border transition-all ${plan === 'SP' ? 'bg-[#00c9cc] text-white border-[#00c9cc]' : 'bg-white text-neutral-500 border-neutral-200'}`}
                          >
                            Sin alumbrado público
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={volverAConsultar}
                      className="text-xs font-bold text-neutral-500 hover:text-neutral-700 flex items-center gap-1"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Volver a consultar
                    </button>
                  </div>

                  <div className="mt-10 pt-6 border-t border-neutral-100 flex items-center gap-4">
                    <button
                      onClick={() => saleMutation.mutate()}
                      disabled={!queryHash || saleMutation.isPending}
                      className="px-8 py-4 bg-gradient-to-r from-[#00c9cc] to-[#00a3a6] text-white font-bold rounded-full hover:scale-105 transition-all shadow-lg shadow-cyan-200 disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed min-w-[200px] flex items-center justify-center gap-2"
                    >
                      {saleMutation.isPending ? (
                        <><Loader2 className="w-5 h-5 animate-spin" /> Procesando...</>
                      ) : (
                        <><Check className="w-4 h-4" /> Confirmar y Pagar</>
                      )}
                    </button>
                    <button
                      onClick={() => { setView('categories'); setSelectedProduct(null); }}
                      className="text-neutral-400 hover:text-neutral-600 text-sm font-medium transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </>
              ) : (
                /* --- VISTA DE CONSULTA / FORMULARIO ESTÁNDAR --- */
                <>
                  <div className="space-y-5 max-w-lg">

                    {selectedProduct.amount === null && (
                      <div>
                        <label className="block text-sm text-neutral-500 mb-1 font-medium">Valor a recargar *</label>
                        <div className="flex items-center gap-2 p-4 border border-neutral-200 rounded-xl focus-within:ring-2 focus-within:ring-[#00c9cc]/20 focus-within:border-[#00c9cc] bg-white transition-all shadow-sm">
                          <span className="text-neutral-400 font-bold">$</span>
                          <input
                            type="text"
                            className="w-full bg-transparent outline-none font-bold text-neutral-800 text-lg placeholder:font-normal placeholder:text-neutral-300"
                            value={customAmount}
                            onChange={handleAmountChange}
                            placeholder="0"
                          />
                          <span className="text-neutral-400 text-xs font-bold">COP</span>
                        </div>
                        <p className="text-[10px] text-neutral-400 mt-1 ml-1">Ingresa el valor exacto a recargar en pesos colombianos.</p>
                      </div>
                    )}

                    <div>
                      <label className="block text-sm text-neutral-500 mb-1 font-medium">Celular de entrega *</label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="312 000 0000"
                        className="w-full p-4 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00c9cc]/20 focus:border-[#00c9cc] shadow-sm transition-all"
                        value={phone}
                        onChange={e => { setPhone(e.target.value.replace(/\D/g, "").slice(0, 10)); setQueryHash(null); setQueryResult(null); setPinStep('consulta'); }}
                      />
                    </div>

                    {isBetting ? (
                      <div>
                        <label className="block text-sm text-neutral-500 mb-1 font-medium">Documento del cliente *</label>
                        <input
                          type="text"
                          placeholder="1023900000"
                          className="w-full p-4 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00c9cc]/20 focus:border-[#00c9cc] shadow-sm transition-all"
                          value={document}
                          onChange={e => setDocument(e.target.value)}
                        />
                      </div>
                    ) : isPinQuery ? (
                      <div>
                        <label className="block text-sm text-neutral-500 mb-1 font-medium">Referencia de factura *</label>
                        <input
                          type="text"
                          placeholder="1234567"
                          className="w-full p-4 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00c9cc]/20 focus:border-[#00c9cc] shadow-sm transition-all"
                          value={reference}
                          onChange={e => { setReference(e.target.value); setQueryHash(null); setQueryResult(null); setPinStep('consulta'); }}
                        />
                        <p className="text-[10px] text-neutral-400 mt-1 ml-1">
                          Consulta la referencia con Refácil para validar el monto antes de pagar.
                        </p>
                      </div>
                    ) : isCellphoneOnly ? null : (
                      <div>
                        <label className="block text-sm text-neutral-500 mb-1 font-medium">Correo electrónico *</label>
                        <input
                          type="email"
                          placeholder="ejemplo@mail.com"
                          className="w-full p-4 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00c9cc]/20 focus:border-[#00c9cc] shadow-sm transition-all"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                        />
                      </div>
                    )}
                  </div>

                  <div className="mt-10 pt-6 border-t border-neutral-100 flex items-center gap-4">
                    {isPinQuery ? (
                      <button
                        onClick={() => queryMutation.mutate()}
                        disabled={!phone || !reference || (selectedProduct.amount === null && !customAmount) || queryMutation.isPending}
                        className="px-8 py-4 bg-gradient-to-r from-[#00c9cc] to-[#00a3a6] text-white font-bold rounded-full hover:scale-105 transition-all shadow-lg shadow-cyan-200 disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed min-w-[200px] flex items-center justify-center gap-2"
                      >
                        {queryMutation.isPending ? (
                          <><Loader2 className="w-5 h-5 animate-spin" /> Consultando...</>
                        ) : (
                          <><FileText className="w-4 h-4" /> Consultar Factura</>
                        )}
                      </button>
                    ) : (
                      <button
                        onClick={() => saleMutation.mutate()}
                        disabled={!phone || (isBetting ? !document : isCellphoneOnly ? false : !email) || (selectedProduct.amount === null && !customAmount) || saleMutation.isPending}
                        className="px-8 py-4 bg-gradient-to-r from-[#00c9cc] to-[#00a3a6] text-white font-bold rounded-full hover:scale-105 transition-all shadow-lg shadow-cyan-200 disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed min-w-[200px] flex items-center justify-center gap-2"
                      >
                        {saleMutation.isPending ? (
                          <><Loader2 className="w-5 h-5 animate-spin" /> Procesando...</>
                        ) : (
                          <><Check className="w-4 h-4" /> Confirmar Venta</>
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => { setView('categories'); setSelectedProduct(null); }}
                      className="text-neutral-400 hover:text-neutral-600 text-sm font-medium transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          /* VISTA 3: CONFIRMACIÓN DE COMPRA */
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-9 h-9 text-emerald-500" />
            </div>
            <h2 className="text-2xl font-black text-neutral-800 mb-1">¡Venta exitosa!</h2>
            <p className="text-neutral-400 text-sm mb-8">La transacción fue procesada correctamente</p>

            {lastSale?.product && (
              <div className="w-full max-w-sm bg-neutral-50 border border-neutral-100 rounded-[2rem] p-6 flex items-center gap-4 mb-6">
                <img
                  src={productImageUrl(lastSale.product.imageUrl)}
                  alt={lastSale.product.name}
                  className="w-14 h-14 object-contain rounded-xl bg-white border border-neutral-100 p-1"
                />
                <div className="flex-1 text-left">
                  <p className="font-black text-neutral-800 leading-tight">{lastSale.product.name}</p>
                  <p className="text-[#00c9cc] font-bold text-sm mt-0.5">
                    ${(((lastSale.sell?.amountCents ?? lastSale.product.amount) || 0) / 100).toLocaleString('es-CO')} COP
                  </p>
                </div>
              </div>
            )}

            {lastSale?.sell?.deliveryData && (() => {
              const deliveryCode = findDeliveryCode(lastSale.sell.deliveryData as Record<string, any>);
              return (
                <>
                  {deliveryCode && (
                    <div className="w-full max-w-sm bg-teal-50 border border-teal-200 rounded-2xl p-5 text-center mb-4">
                      <span className="text-[10px] font-black text-neutral-500 uppercase tracking-widest">Tu código</span>
                      <p className="text-2xl font-black text-teal-700 tracking-widest my-2 break-all">{deliveryCode}</p>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(deliveryCode);
                          setPinCopied(true);
                          setTimeout(() => setPinCopied(false), 2000);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-900 transition-colors"
                      >
                        {pinCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {pinCopied ? "Copiado" : "Copiar código"}
                      </button>
                    </div>
                  )}
                  <div className="w-full max-w-sm bg-white border border-neutral-100 rounded-2xl p-4 text-left mb-8 space-y-1">
                    <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Detalles de la entrega</span>
                    {Object.entries(lastSale.sell.deliveryData as Record<string, any>)
                      .filter(([, v]) => v !== null && v !== undefined && typeof v !== 'object')
                      .map(([k, v]) => (
                        <p key={k} className="text-xs text-neutral-600"><span className="font-bold">{k}:</span> {String(v)}</p>
                      ))}
                  </div>
                </>
              );
            })()}

            <button
              onClick={() => { setView('categories'); setLastSale(null); }}
              className="w-full max-w-sm bg-[#00d2ff] text-white font-black uppercase tracking-widest text-xs py-4 rounded-full shadow-lg shadow-cyan-100 hover:scale-105 transition-all"
            >
              Hacer otra venta
            </button>
          </div>
        )}
      </div>

      {/* -----------------------------------------------------------
          RIGHT SIDE: ÚLTIMAS VENTAS
      ----------------------------------------------------------- */}
      <div className="flex-1 space-y-6 bg-white p-6 rounded-[32px] border border-neutral-100 shadow-sm flex flex-col h-full sticky top-0 overflow-hidden">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-neutral-800">Últimas ventas</h2>
        </div>

        {isLoadingSells ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-[#00c9cc] animate-spin" />
          </div>
        ) : sells.length > 0 ? (
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
            {sells.map((sell: any) => (
              <div key={sell.id} className="p-3 rounded-xl border border-neutral-100 flex items-center justify-between hover:bg-neutral-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-cyan-50 text-cyan-500 flex items-center justify-center flex-shrink-0">
                    <Ticket className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-neutral-800 text-xs">Venta #{sell.id.slice(0, 6)}</p>
                    <p className="text-[10px] text-neutral-500">{new Date(sell.createdAt).toLocaleDateString('es-CO')}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-cyan-600 text-sm">${((sell.amountCents || 0) / 100).toLocaleString('es-CO')}</p>
                  <p className="text-[9px] uppercase font-bold text-neutral-400">{sell.status}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
            <div className="relative mb-6">
              <div className="w-40 h-40 bg-gradient-to-tr from-cyan-300 to-blue-500 rounded-full flex items-center justify-center shadow-lg relative overflow-hidden">
                <div className="w-24 h-24 bg-[#6c48ff] rounded-full flex items-center justify-center shadow-inner z-10">
                  <div className="text-white text-5xl font-black italic">!</div>
                </div>
                <div className="absolute top-4 left-4 w-6 h-6 bg-purple-500 rounded-full blur-sm" />
              </div>
            </div>
            <h3 className="text-2xl font-black text-neutral-800 mb-2">Sin resultados</h3>
            <p className="text-neutral-500 text-xs leading-relaxed max-w-[200px]">
              Aún no tienes ventas registradas.
            </p>
          </div>
        )}
      </div>

      {/* -----------------------------------------------------------
          MODAL: PASO 1 (Marcas) y PASO 2 (Productos)
      ----------------------------------------------------------- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] w-full max-w-4xl shadow-2xl flex flex-col h-[82vh] overflow-hidden">

            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 pb-4 border-b border-neutral-100 flex-shrink-0">
              <div className="flex items-center gap-3">
                {modalStep === 'products' && (
                  <button
                    onClick={() => setModalStep('brands')}
                    className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500 transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}
                <div>
                  <h2 className="text-xl font-black text-neutral-900">
                    {modalStep === 'brands'
                      ? (activeGroup?.name || 'Selecciona un operador')
                      : activeBrand?.name || 'Productos'}
                  </h2>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {modalStep === 'brands'
                      ? `${brandsInCategory.length} operador${brandsInCategory.length !== 1 ? 'es' : ''} disponible${brandsInCategory.length !== 1 ? 's' : ''}`
                      : `${brandProducts.length} producto${brandProducts.length !== 1 ? 's' : ''} disponible${brandProducts.length !== 1 ? 's' : ''}`
                    }
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
              {isLoadingProducts ? (
                <div className="flex justify-center items-center h-full">
                  <Loader2 className="w-8 h-8 text-[#00c9cc] animate-spin" />
                </div>

              ) : modalStep === 'brands' ? (
                /* --- PASO 1: MARCAS/OPERADORES --- */
                brandsInCategory.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                    {brandsInCategory.map(brand => (
                      <button
                        key={brand.key}
                        onClick={() => selectBrand(brand.key)}
                        className="bg-white p-5 rounded-2xl border border-neutral-100 hover:border-[#00c9cc] hover:shadow-lg transition-all flex flex-col items-center justify-center gap-3 h-36 group"
                      >
                        {/* Logo con fallback a texto */}
                        <div className="w-14 h-14 rounded-xl bg-neutral-50 border border-neutral-100 flex items-center justify-center overflow-hidden group-hover:border-[#00c9cc]/30 transition-colors">
                          <img
                            src={productImageUrl(brand.imageUrl)}
                            alt={brand.name}
                            className="w-12 h-12 object-contain"
                            onError={e => {
                              const el = e.target as HTMLImageElement;
                              el.style.display = 'none';
                              el.parentElement!.innerHTML = `<span class="text-lg font-black text-neutral-400">${brand.name.charAt(0)}</span>`;
                            }}
                          />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-bold text-neutral-800 line-clamp-1 group-hover:text-[#00c9cc] transition-colors">{brand.name}</p>
                          <p className="text-[10px] text-neutral-400 mt-0.5">
                            {brand.productCount} plan{brand.productCount !== 1 ? 'es' : ''}
                            {brand.hasVariableAmount ? ' · Monto variable' : ''}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-neutral-400">
                    <Box className="w-12 h-12 mb-4 opacity-30" />
                    <p>No hay operadores en esta categoría.</p>
                  </div>
                )

              ) : (
                /* --- PASO 2: PRODUCTOS DE LA MARCA --- */
                brandProducts.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {brandProducts.map(p => (
                      <button
                        key={p.id}
                        onClick={() => selectProduct(p)}
                        className="bg-white p-5 rounded-2xl border-2 border-neutral-100 hover:border-[#00c9cc] hover:shadow-md transition-all text-left group"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="w-10 h-10 rounded-lg bg-neutral-50 border border-neutral-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                            <img
                              src={productImageUrl(p.imageUrl)}
                              alt={p.name}
                              className="w-8 h-8 object-contain"
                              onError={e => {
                                const el = e.target as HTMLImageElement;
                                el.style.display = 'none';
                                el.parentElement!.innerHTML = `<span class="text-sm font-black text-neutral-400">${p.name.charAt(0)}</span>`;
                              }}
                            />
                          </div>
                          {p.commissionRate && (
                            <span className="text-[9px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full border border-green-100">
                              +{p.commissionType === 'percent' ? `${p.commissionRate}%` : `$${(p.commissionRate / 100).toLocaleString()}`}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-neutral-800 line-clamp-2 leading-tight mb-2 group-hover:text-[#00c9cc] transition-colors">{p.name}</p>
                        {p.amount ? (
                          <p className="text-base font-black text-neutral-700">${(p.amount / 100).toLocaleString('es-CO')}<span className="text-[10px] font-normal text-neutral-400 ml-1">COP</span></p>
                        ) : (
                          <span className="inline-block text-[10px] font-bold text-[#00c9cc] bg-[#00c9cc]/10 px-2 py-0.5 rounded-full border border-[#00c9cc]/20">Precio Variable</span>
                        )}
                        {p.meta?.tag && (
                          <span className="mt-2 inline-block text-[9px] font-bold text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded-full">{p.meta.tag}</span>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-neutral-400">
                    <Box className="w-12 h-12 mb-4 opacity-30" />
                    <p>No hay productos para este operador.</p>
                  </div>
                )
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
