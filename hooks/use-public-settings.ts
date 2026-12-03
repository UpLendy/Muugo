import { useQuery } from "@tanstack/react-query";
import { settingsService } from "@/services/settings.service";

// Caché de 5 minutos: este dato cambia poco (lo edita un admin ocasionalmente)
// y es seguro mostrarlo levemente desactualizado.
export function usePublicSettings() {
  return useQuery({
    queryKey: ["publicSettings"],
    queryFn: settingsService.getPublicSettings,
    staleTime: 5 * 60 * 1000,
  });
}
