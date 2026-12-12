import { permanentRedirect } from "next/navigation";

// /tools has one tool today, so send visitors straight to it.
export default function ToolsPage() {
  permanentRedirect("/tools/system-check");
}
