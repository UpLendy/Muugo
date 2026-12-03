"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { authService } from "@/services/auth.service";
import { sellerOnlyPaths } from "@/lib/role-nav";

const adminPaths = ['/admin'];

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const router = useRouter();
  const pathname = usePathname();
  const isAdmin = !!user?.roles?.includes('admin');
  const isSeller = !!user?.roles?.includes('seller');
  // Un usuario que solo tiene rol customer (sin seller ni admin) no vende/cobra:
  // su "inicio" es Mis cursos, no el dashboard de vendedor.
  const isCustomerOnly = !!user?.roles?.includes('customer') && !isSeller && !isAdmin;

  useEffect(() => {
    // El usuario persistido en localStorage puede quedar desactualizado (ej. roles
    // o tienda asignados después del último login). Al hidratar una sesión ya
    // autenticada, refrescamos contra /auth/me para que datos como "roles" reflejen
    // el estado real sin necesidad de cerrar y volver a iniciar sesión.
    if (!hasHydrated || !isAuthenticated) return;
    authService.getMe().then(updateUser).catch(() => {});
  }, [hasHydrated, isAuthenticated, updateUser]);

  useEffect(() => {
    // Esperamos a que Zustand termine de rehidratar desde localStorage antes de
    // decidir si redirigir: en una carga dura (ej. redirect de vuelta de una
    // pasarela de pago), isAuthenticated arranca en false por un instante y
    // dispara un redirect a /login seguido de un segundo redirect a /, aunque
    // la sesión sí exista.
    if (!hasHydrated) return;

    // Definimos las rutas públicas que no requieren autenticación
    const publicPaths = ['/login', '/register', '/bienvenida'];
    const isPublicPath = publicPaths.includes(pathname);

    if (!isAuthenticated && !isPublicPath) {
      router.replace('/login');
    } else if (isAuthenticated && (pathname === '/login' || pathname === '/register')) {
      // Un usuario que solo es cliente final no tiene nada que hacer en el
      // dashboard de vendedor: su "inicio" es Mis cursos.
      router.replace(isCustomerOnly ? '/mis-cursos' : '/');
    } else if (isAuthenticated && isCustomerOnly && sellerOnlyPaths.includes(pathname)) {
      // Un cliente final que entra a cualquier ruta de venta (ej. por un enlace
      // viejo o escrita a mano) se manda a Mis cursos, no solo desde "/".
      router.replace('/mis-cursos');
    } else if (isAuthenticated && adminPaths.includes(pathname) && !isAdmin) {
      // El backend ya bloquea /admin/* a no-admins; esto solo evita que la UI
      // se muestre antes de que llegue el 403.
      router.replace('/');
    }
  }, [hasHydrated, isAuthenticated, isAdmin, isCustomerOnly, pathname, router]);

  // Mientras resolvemos (hidratación pendiente, no autenticado en ruta privada,
  // o usuario sin rol admin en una ruta de admin), spinner. Las rutas públicas
  // se renderizan de inmediato (incluso antes de hidratar) para que tengan
  // contenido real en el HTML servido y Google pueda indexarlas.
  const publicPaths = ['/login', '/register', '/bienvenida'];
  const isPublicPath = publicPaths.includes(pathname);
  const isBlockedAdminPath = isAuthenticated && adminPaths.includes(pathname) && !isAdmin;
  const isRedirectingHome = isAuthenticated && isCustomerOnly && sellerOnlyPaths.includes(pathname);

  if (!isPublicPath && (!hasHydrated || !isAuthenticated || isBlockedAdminPath || isRedirectingHome)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
         <div className="w-12 h-12 border-4 border-neutral-200 border-t-[#eb0028] rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
