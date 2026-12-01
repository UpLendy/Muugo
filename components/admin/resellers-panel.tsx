"use client";

import React, { useState } from "react";
import {
  ChevronDown, Loader2, RefreshCw, X, AlertTriangle, Plus, Search, CheckCircle2, XCircle,
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  resellerPermissionsService, ResellerApplication, ResellerApplicationStatus,
  SellerPermission, SellerPermissionStatus, PermissionScopeItem,
} from "@/services/reseller-permissions.service";
import { catalogService } from "@/services/catalog.service";
import { coursesService, CourseAdmin } from "@/services/courses.service";
import { courseQuotaService, QuotaAdmin } from "@/services/course-quota.service";
import { adminService } from "@/services/admin.service";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const APPLICATION_STATUS_META: Record<ResellerApplicationStatus, { label: string; className: string }> = {
  pending: { label: "Pendiente", className: "text-amber-600 bg-amber-50 border-amber-100" },
  approved: { label: "Aprobada", className: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  rejected: { label: "Rechazada", className: "text-red-600 bg-red-50 border-red-100" },
};

const PERMISSION_STATUS_META: Record<SellerPermissionStatus, { label: string; className: string }> = {
  active: { label: "Activo", className: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  suspended: { label: "Suspendido", className: "text-amber-600 bg-amber-50 border-amber-100" },
  revoked: { label: "Retirado", className: "text-red-600 bg-red-50 border-red-100" },
};

function permissionLabel(p: { categoryName: string | null; productName: string | null; courseTitle: string | null }) {
  if (p.courseTitle) return `Curso: ${p.courseTitle}`;
  if (p.productName) return `Producto: ${p.productName}`;
  if (p.categoryName) return `Categoría: ${p.categoryName}`;
  return "Permiso";
}

type ScopeItem = PermissionScopeItem & { label: string };

function ScopeAdder({ onAdd }: { onAdd: (item: ScopeItem) => void }) {
  const [scopeType, setScopeType] = useState<"category" | "product" | "course">("category");
  const [categoryId, setCategoryId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [productId, setProductId] = useState("");

  const { data: categoriesData } = useQuery({
    queryKey: ["adminRootCategories"],
    queryFn: () => catalogService.getCategories(),
  });
  const categories = categoriesData?.data || [];

  const { data: coursesData } = useQuery({
    queryKey: ["adminCoursesForPermissions"],
    queryFn: () => coursesService.listCourses({ limit: 100 }),
  });
  const courses: CourseAdmin[] = coursesData?.data || [];

  const { data: productsData, isFetching: isSearchingProducts, refetch: searchProducts } = useQuery({
    queryKey: ["adminProductsForPermissions", productSearch],
    queryFn: () => catalogService.getProducts({ search: productSearch, limit: 10 }),
    enabled: false,
  });
  const products = productsData?.data || [];

  const handleAdd = () => {
    if (scopeType === "category" && categoryId) {
      const cat = categories.find((c: { id: number; name: string }) => String(c.id) === categoryId);
      onAdd({ categoryId: Number(categoryId), label: `Categoría: ${cat?.name || categoryId}` });
      setCategoryId("");
    } else if (scopeType === "course" && courseId) {
      const course = courses.find((c) => c.id === courseId);
      onAdd({ courseId, label: `Curso: ${course?.title || courseId}` });
      setCourseId("");
    } else if (scopeType === "product" && productId) {
      const product = products.find((p: { id: number; name: string }) => String(p.id) === productId);
      onAdd({ productId: Number(productId), label: `Producto: ${product?.name || productId}` });
      setProductId("");
    }
  };

  return (
    <div className="border border-dashed border-neutral-200 rounded-2xl p-4 space-y-3">
      <div className="flex gap-2">
        {[
          { key: "category", label: "Categoría" },
          { key: "product", label: "Producto" },
          { key: "course", label: "Curso" },
        ].map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setScopeType(opt.key as "category" | "product" | "course")}
            className={cn(
              "text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-full border transition-all",
              scopeType === opt.key ? "bg-neutral-900 text-white border-neutral-900" : "border-neutral-200 text-neutral-500 hover:bg-neutral-50"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {scopeType === "category" && (
        <div className="relative">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full appearance-none bg-neutral-50 border border-neutral-200 rounded-xl pl-4 pr-9 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
          >
            <option value="">Selecciona una categoría...</option>
            {categories.map((c: { id: number; name: string }) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300 pointer-events-none" />
        </div>
      )}

      {scopeType === "course" && (
        <div className="relative">
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="w-full appearance-none bg-neutral-50 border border-neutral-200 rounded-xl pl-4 pr-9 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
          >
            <option value="">Selecciona un curso...</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300 pointer-events-none" />
        </div>
      )}

      {scopeType === "product" && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Buscar producto por nombre..."
              className="flex-1 bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
            />
            <button
              type="button"
              onClick={() => searchProducts()}
              disabled={!productSearch.trim() || isSearchingProducts}
              className="p-2.5 bg-neutral-100 text-neutral-500 rounded-xl hover:bg-neutral-200 transition-colors disabled:opacity-40"
            >
              {isSearchingProducts ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </button>
          </div>
          {products.length > 0 && (
            <div className="relative">
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full appearance-none bg-neutral-50 border border-neutral-200 rounded-xl pl-4 pr-9 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
              >
                <option value="">Selecciona un producto...</option>
                {products.map((p: { id: number; name: string }) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300 pointer-events-none" />
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={handleAdd}
        disabled={(scopeType === "category" && !categoryId) || (scopeType === "course" && !courseId) || (scopeType === "product" && !productId)}
        className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded-full bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition-all disabled:opacity-40"
      >
        <Plus className="w-3.5 h-3.5" /> Agregar
      </button>
    </div>
  );
}

function ApplicationDetailModal({
  application, onClose, onDone,
}: { application: ResellerApplication; onClose: () => void; onDone: () => void }) {
  const [mode, setMode] = useState<"view" | "approve" | "reject">("view");
  const [scopes, setScopes] = useState<ScopeItem[]>([]);
  const [approveNote, setApproveNote] = useState("");
  const [rejectNote, setRejectNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const approveMutation = useMutation({
    mutationFn: () => resellerPermissionsService.approveApplication(application.id, {
      permissions: scopes.map(({ categoryId, productId, courseId }) => ({ categoryId, productId, courseId })),
      note: approveNote.trim() || undefined,
    }),
    onSuccess: onDone,
    onError: (err: unknown) => {
      const response = (err as { response?: { data?: { error?: { message?: string } } } })?.response;
      setError(response?.data?.error?.message || "No se pudo aprobar la solicitud");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => resellerPermissionsService.rejectApplication(application.id, rejectNote.trim()),
    onSuccess: onDone,
    onError: (err: unknown) => {
      const response = (err as { response?: { data?: { error?: { message?: string } } } })?.response;
      setError(response?.data?.error?.message || "No se pudo rechazar la solicitud");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-neutral-100">
          <div>
            <h3 className="text-lg font-black text-neutral-900">{application.fullName}</h3>
            <p className="text-xs text-neutral-400 mt-0.5">{application.whatsapp} · {application.city}, {application.country}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Canales</span>
              <p className="text-neutral-700 font-bold mt-1">{application.channels.join(", ")}</p>
            </div>
            <div>
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">¿Ya vende?</span>
              <p className="text-neutral-700 font-bold mt-1">{application.isAlreadySelling ? "Sí" : "No"}</p>
            </div>
            <div>
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">¿Cliente de Refácil?</span>
              <p className="text-neutral-700 font-bold mt-1">
                {application.isExistingCustomer ? `Sí · ${application.existingCustomerWhatsapp}` : "No"}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">¿Cómo se enteró?</span>
              <p className="text-neutral-700 font-bold mt-1">{application.referralSource}</p>
            </div>
          </div>
          <div>
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Qué quiere vender</span>
            <p className="text-neutral-700 mt-1">{application.requestedScopeText}</p>
          </div>

          {application.status !== "pending" && (
            <div className="flex items-start gap-2 bg-neutral-50 border border-neutral-100 rounded-2xl p-3">
              <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-full border", APPLICATION_STATUS_META[application.status].className)}>
                {APPLICATION_STATUS_META[application.status].label}
              </span>
              {application.reviewNote && <p className="text-xs text-neutral-500">{application.reviewNote}</p>}
            </div>
          )}

          {application.status === "pending" && mode === "view" && (
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setMode("approve")}
                className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest px-5 py-2.5 rounded-full bg-emerald-500 text-white hover:scale-105 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" /> Aprobar
              </button>
              <button
                onClick={() => setMode("reject")}
                className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest px-5 py-2.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 transition-all"
              >
                <XCircle className="w-4 h-4" /> Rechazar
              </button>
            </div>
          )}

          {mode === "approve" && (
            <div className="space-y-3 border-t border-neutral-100 pt-4">
              <p className="text-xs font-bold text-neutral-700">Permisos a otorgar</p>
              <ScopeAdder onAdd={(item) => setScopes((prev) => [...prev, item])} />
              {scopes.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {scopes.map((s, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-neutral-100 text-neutral-700 px-3 py-1.5 rounded-full">
                      {s.label}
                      <button onClick={() => setScopes((prev) => prev.filter((_, i) => i !== idx))} className="text-neutral-400 hover:text-neutral-700">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <textarea
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                placeholder="Nota (opcional)"
                rows={2}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100 resize-none"
              />
              {error && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-2xl p-3">
                  <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] text-red-700 font-medium">{error}</p>
                </div>
              )}
              <button
                onClick={() => { setError(null); approveMutation.mutate(); }}
                disabled={scopes.length === 0 || approveMutation.isPending}
                className="w-full bg-emerald-500 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-emerald-100 hover:scale-105 transition-all disabled:opacity-50"
              >
                {approveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Confirmar aprobación"}
              </button>
            </div>
          )}

          {mode === "reject" && (
            <div className="space-y-3 border-t border-neutral-100 pt-4">
              <p className="text-xs font-bold text-neutral-700">Motivo del rechazo</p>
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                rows={3}
                required
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100 resize-none"
              />
              {error && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-2xl p-3">
                  <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] text-red-700 font-medium">{error}</p>
                </div>
              )}
              <button
                onClick={() => { setError(null); rejectMutation.mutate(); }}
                disabled={!rejectNote.trim() || rejectMutation.isPending}
                className="w-full bg-red-500 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-red-100 hover:scale-105 transition-all disabled:opacity-50"
              >
                {rejectMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Confirmar rechazo"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ApplicationsQueue() {
  const [status, setStatus] = useState<ResellerApplicationStatus | "">("pending");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ResellerApplication | null>(null);
  const limit = 20;
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["adminResellerApplications", status, page],
    queryFn: () => resellerPermissionsService.listApplications({ status: status || undefined, page, limit }),
    placeholderData: (prev) => prev,
  });

  const applications: ResellerApplication[] = data?.data || [];
  const total: number = data?.total ?? 0;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["adminResellerApplications"] });

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Estado</span>
            <div className="relative">
              <select
                value={status}
                onChange={(e) => { setStatus(e.target.value as ResellerApplicationStatus | ""); setPage(1); }}
                className="appearance-none bg-white border border-neutral-200 rounded-xl pl-4 pr-9 py-2.5 text-xs font-bold text-neutral-700 focus:outline-none focus:ring-2 focus:ring-cyan-100 min-w-[150px]"
              >
                <option value="">Todos</option>
                {Object.entries(APPLICATION_STATUS_META).map(([slug, meta]) => (
                  <option key={slug} value={slug}>{meta.label}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300 pointer-events-none" />
            </div>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="p-3 bg-neutral-100 text-neutral-500 rounded-xl hover:bg-neutral-200 transition-colors"
            title="Refrescar"
          >
            {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-neutral-100">
              {["Solicitante", "WhatsApp", "Canales", "Estado", "Fecha", ""].map((head) => (
                <th key={head} className="p-4 text-left text-xs font-black text-neutral-400 uppercase tracking-widest">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="p-20 text-center"><Loader2 className="w-6 h-6 animate-spin text-neutral-300 mx-auto" /></td></tr>
            ) : applications.length === 0 ? (
              <tr><td colSpan={6} className="p-20 text-center text-neutral-300 font-medium italic">No hay solicitudes con estos filtros</td></tr>
            ) : (
              applications.map((app) => (
                <tr key={app.id} className="border-b border-neutral-50 hover:bg-neutral-50 transition-colors">
                  <td className="p-4 text-xs font-bold text-neutral-800">{app.fullName}</td>
                  <td className="p-4 text-xs font-mono text-neutral-500">{app.whatsapp}</td>
                  <td className="p-4 text-[11px] text-neutral-500">{app.channels.join(", ")}</td>
                  <td className="p-4">
                    <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-full border", APPLICATION_STATUS_META[app.status].className)}>
                      {APPLICATION_STATUS_META[app.status].label}
                    </span>
                  </td>
                  <td className="p-4 text-xs font-mono text-neutral-500 whitespace-nowrap">{new Date(app.createdAt).toLocaleDateString("es-CO")}</td>
                  <td className="p-4 text-right whitespace-nowrap">
                    <button onClick={() => setSelected(app)} className="text-[10px] font-black uppercase tracking-widest text-cyan-600 hover:text-cyan-700">
                      Ver detalle
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between pt-6 mt-4 border-t border-neutral-100">
        <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
          Página {page} · {total} resultado{total !== 1 ? "s" : ""}
        </span>
        <div className="flex items-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 rounded-xl bg-neutral-100 text-neutral-600 text-xs font-bold disabled:opacity-40 hover:bg-neutral-200 transition-colors">
            Anterior
          </button>
          <button onClick={() => setPage((p) => p + 1)} disabled={page * limit >= total} className="px-4 py-2 rounded-xl bg-neutral-100 text-neutral-600 text-xs font-bold disabled:opacity-40 hover:bg-neutral-200 transition-colors">
            Siguiente
          </button>
        </div>
      </div>

      {selected && (
        <ApplicationDetailModal
          application={selected}
          onClose={() => setSelected(null)}
          onDone={() => { setSelected(null); invalidate(); }}
        />
      )}
    </div>
  );
}

function GrantPermissionForm({ sellerProfileId, onClose, onDone }: { sellerProfileId: string; onClose: () => void; onDone: () => void }) {
  const [scope, setScope] = useState<ScopeItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => {
      if (!scope) throw new Error("Selecciona un alcance");
      const { categoryId, productId, courseId } = scope;
      return resellerPermissionsService.grantPermission({ sellerProfileId, categoryId, productId, courseId });
    },
    onSuccess: onDone,
    onError: (err: unknown) => {
      const response = (err as { response?: { data?: { error?: { message?: string } } } })?.response;
      setError(response?.data?.error?.message || "No se pudo otorgar el permiso");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-neutral-900">Otorgar permiso</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <ScopeAdder onAdd={(item) => setScope(item)} />
        {scope && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-neutral-100 text-neutral-700 px-3 py-1.5 rounded-full">
            {scope.label}
            <button onClick={() => setScope(null)} className="text-neutral-400 hover:text-neutral-700">
              <X className="w-3 h-3" />
            </button>
          </span>
        )}
        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-2xl p-3">
            <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-red-700 font-medium">{error}</p>
          </div>
        )}
        <button
          onClick={() => { setError(null); mutation.mutate(); }}
          disabled={!scope || mutation.isPending}
          className="w-full bg-neutral-900 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg hover:scale-105 transition-all disabled:opacity-50"
        >
          {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Otorgar"}
        </button>
      </div>
    </div>
  );
}

function SuspendPermissionForm({ permission, onClose, onDone }: { permission: SellerPermission; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");

  const mutation = useMutation({
    mutationFn: () => resellerPermissionsService.suspendPermission(permission.id, reason.trim() || undefined),
    onSuccess: onDone,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-neutral-900">Suspender permiso</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-neutral-400">{permissionLabel(permission)}</p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Motivo (opcional)"
          rows={3}
          className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100 resize-none"
        />
        <button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="w-full bg-amber-500 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg shadow-amber-100 hover:scale-105 transition-all disabled:opacity-50"
        >
          {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Suspender"}
        </button>
      </div>
    </div>
  );
}

function AdjustQuotaForm({ sellerProfileId, onClose, onDone }: { sellerProfileId: string; onClose: () => void; onDone: () => void }) {
  const [courseId, setCourseId] = useState("");
  const [seatsDelta, setSeatsDelta] = useState("1");
  const [maxDurationMonths, setMaxDurationMonths] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data: coursesData } = useQuery({
    queryKey: ["adminCoursesForQuota"],
    queryFn: () => coursesService.listCourses({ limit: 100 }),
  });
  const courses: CourseAdmin[] = coursesData?.data || [];

  const mutation = useMutation({
    mutationFn: () => courseQuotaService.adjustQuota({
      sellerProfileId,
      courseId,
      seatsDelta: Number(seatsDelta),
      maxDurationMonths: maxDurationMonths ? Number(maxDurationMonths) : undefined,
      note: note.trim() || undefined,
    }),
    onSuccess: onDone,
    onError: (err: unknown) => {
      const response = (err as { response?: { data?: { error?: { message?: string } } } })?.response;
      setError(response?.data?.error?.message || "No se pudo ajustar el cupo");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-neutral-900">Ajustar cupo</h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-1">
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Curso</span>
          <div className="relative">
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full appearance-none bg-neutral-50 border border-neutral-200 rounded-xl pl-4 pr-9 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
            >
              <option value="">Selecciona un curso...</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300 pointer-events-none" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Cupos (+/-)</span>
            <input
              type="number" value={seatsDelta} onChange={(e) => setSeatsDelta(e.target.value)}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Duración máx. (meses)</span>
            <input
              type="number" min={1} max={12} value={maxDurationMonths} onChange={(e) => setMaxDurationMonths(e.target.value)}
              placeholder="opcional"
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>
        </div>
        <textarea
          value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota (opcional)" rows={2}
          className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100 resize-none"
        />
        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-2xl p-3">
            <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-red-700 font-medium">{error}</p>
          </div>
        )}
        <button
          onClick={() => { setError(null); mutation.mutate(); }}
          disabled={!courseId || !seatsDelta || mutation.isPending}
          className="w-full bg-neutral-900 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-lg hover:scale-105 transition-all disabled:opacity-50"
        >
          {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Ajustar"}
        </button>
      </div>
    </div>
  );
}

function SellerPermissionsAndQuotas() {
  const [emailSearch, setEmailSearch] = useState("");
  const [selectedSellerId, setSelectedSellerId] = useState<string | null>(null);
  const [selectedSellerEmail, setSelectedSellerEmail] = useState<string | null>(null);
  const [showGrant, setShowGrant] = useState(false);
  const [showAdjustQuota, setShowAdjustQuota] = useState(false);
  const [suspending, setSuspending] = useState<SellerPermission | null>(null);
  const queryClient = useQueryClient();

  const { data: sellersData, isFetching: isSearchingSellers, refetch: searchSellers } = useQuery({
    queryKey: ["adminSellersSearch", emailSearch],
    queryFn: () => adminService.getUsers({ email: emailSearch || undefined, role: "seller", limit: 10 }),
    enabled: false,
  });
  const sellers = sellersData?.data || [];

  const { data: permissionsData, isLoading: isLoadingPermissions } = useQuery({
    queryKey: ["adminSellerPermissions", selectedSellerId],
    queryFn: () => resellerPermissionsService.listPermissions({ sellerProfileId: selectedSellerId!, limit: 100 }),
    enabled: !!selectedSellerId,
  });
  const permissions: SellerPermission[] = permissionsData?.data || [];

  const { data: quotasData, isLoading: isLoadingQuotas } = useQuery({
    queryKey: ["adminSellerQuotas", selectedSellerId],
    queryFn: () => courseQuotaService.listQuotas({ sellerProfileId: selectedSellerId!, limit: 100 }),
    enabled: !!selectedSellerId,
  });
  const quotas: QuotaAdmin[] = quotasData?.data || [];

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["adminSellerPermissions", selectedSellerId] });
    queryClient.invalidateQueries({ queryKey: ["adminSellerQuotas", selectedSellerId] });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end gap-3">
        <div className="flex-1 space-y-1">
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Buscar revendedor por correo</span>
          <input
            value={emailSearch}
            onChange={(e) => setEmailSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && searchSellers()}
            placeholder="correo@ejemplo.com"
            className="w-full bg-white border border-neutral-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-100"
          />
        </div>
        <button
          onClick={() => searchSellers()}
          disabled={!emailSearch.trim() || isSearchingSellers}
          className="p-3 bg-neutral-100 text-neutral-500 rounded-xl hover:bg-neutral-200 transition-colors disabled:opacity-40"
        >
          {isSearchingSellers ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </button>
      </div>

      {sellers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {sellers.map((s: { id: string; email: string; firstName?: string; lastName?: string }) => (
            <button
              key={s.id}
              onClick={() => { setSelectedSellerId(s.id); setSelectedSellerEmail(s.email); }}
              className={cn(
                "text-xs font-bold px-4 py-2 rounded-full border transition-all",
                selectedSellerId === s.id ? "bg-neutral-900 text-white border-neutral-900" : "border-neutral-200 text-neutral-600 hover:bg-neutral-50"
              )}
            >
              {s.firstName} {s.lastName} · {s.email}
            </button>
          ))}
        </div>
      )}

      {selectedSellerId && (
        <div className="border border-neutral-100 rounded-2xl p-5 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm font-black text-neutral-800">{selectedSellerEmail}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowGrant(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded-full bg-neutral-900 text-white hover:scale-105 transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Otorgar permiso
              </button>
              <button
                onClick={() => setShowAdjustQuota(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded-full border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Ajustar cupo de curso
              </button>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-3">Permisos</p>
            {isLoadingPermissions ? (
              <Loader2 className="w-5 h-5 animate-spin text-neutral-300" />
            ) : permissions.length === 0 ? (
              <p className="text-xs text-neutral-400 italic">Sin permisos otorgados.</p>
            ) : (
              <div className="space-y-2">
                {permissions.map((p) => (
                  <div key={p.id} className="flex items-center justify-between border border-neutral-100 rounded-xl p-3 flex-wrap gap-2">
                    <p className="text-xs font-bold text-neutral-700">{permissionLabel(p)}</p>
                    <div className="flex items-center gap-2">
                      <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-full border", PERMISSION_STATUS_META[p.status].className)}>
                        {PERMISSION_STATUS_META[p.status].label}
                      </span>
                      {p.status === "active" && (
                        <button onClick={() => setSuspending(p)} className="text-[10px] font-black uppercase tracking-widest text-amber-600 hover:text-amber-700">
                          Suspender
                        </button>
                      )}
                      {p.status !== "revoked" && (
                        <button
                          onClick={() => resellerPermissionsService.revokePermission(p.id).then(invalidate)}
                          className="text-[10px] font-black uppercase tracking-widest text-red-500 hover:text-red-600"
                        >
                          Retirar
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-3">Cupos de cursos</p>
            {isLoadingQuotas ? (
              <Loader2 className="w-5 h-5 animate-spin text-neutral-300" />
            ) : quotas.length === 0 ? (
              <p className="text-xs text-neutral-400 italic">Sin cupos de cursos asignados.</p>
            ) : (
              <div className="space-y-2">
                {quotas.map((q) => (
                  <div key={q.id} className="flex items-center justify-between border border-neutral-100 rounded-xl p-3">
                    <p className="text-xs font-bold text-neutral-700">{q.courseTitle}</p>
                    <p className="text-[11px] text-neutral-400">
                      {q.usedSeats}/{q.totalSeats} usados · {q.remainingSeats} disponibles · hasta {q.maxDurationMonths} mes{q.maxDurationMonths !== 1 ? "es" : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showGrant && selectedSellerId && (
        <GrantPermissionForm
          sellerProfileId={selectedSellerId}
          onClose={() => setShowGrant(false)}
          onDone={() => { setShowGrant(false); invalidate(); }}
        />
      )}

      {showAdjustQuota && selectedSellerId && (
        <AdjustQuotaForm
          sellerProfileId={selectedSellerId}
          onClose={() => setShowAdjustQuota(false)}
          onDone={() => { setShowAdjustQuota(false); invalidate(); }}
        />
      )}

      {suspending && (
        <SuspendPermissionForm
          permission={suspending}
          onClose={() => setSuspending(null)}
          onDone={() => { setSuspending(null); invalidate(); }}
        />
      )}
    </div>
  );
}

export function ResellersPanel() {
  const [section, setSection] = useState<"applications" | "permissions">("applications");

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex items-center gap-6 border-b border-neutral-100">
        {[
          { key: "applications", label: "Solicitudes" },
          { key: "permissions", label: "Permisos y cupos" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setSection(t.key as "applications" | "permissions")}
            className={cn(
              "pb-3 text-xs font-black uppercase tracking-widest transition-all relative",
              section === t.key ? "text-neutral-800" : "text-neutral-300 hover:text-neutral-500"
            )}
          >
            {t.label}
            {section === t.key && <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#eb0028] rounded-full" />}
          </button>
        ))}
      </div>

      {section === "applications" ? <ApplicationsQueue /> : <SellerPermissionsAndQuotas />}
    </div>
  );
}
