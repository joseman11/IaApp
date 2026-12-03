import { useSyncExternalStore } from "react";

export function useMedia(consulta) {
  return useSyncExternalStore(
    (avisar) => {
      const media = window.matchMedia(consulta);
      media.addEventListener("change", avisar);
      return () => media.removeEventListener("change", avisar);
    },
    () => window.matchMedia(consulta).matches,
  );
}
