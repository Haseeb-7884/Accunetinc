"use client";

import { useCallback } from "react";
import { toast } from "../ui/toast";

/** Back-compat wrapper: const [node, show] = useToast(); show("Saved") → global toast. */
export function useToast() {
  const show = useCallback((text: string, error = false) => (error ? toast.error(text) : toast.success(text)), []);
  return [null, show] as const;
}
