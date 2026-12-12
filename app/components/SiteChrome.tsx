"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Hides the marketing header, footer and chatbot inside the dashboards. */
export default function SiteChrome({ children }: { children: ReactNode }) {
  const path = usePathname();
  if (path.startsWith("/admin") || path.startsWith("/vendor")) return null;
  return <>{children}</>;
}
