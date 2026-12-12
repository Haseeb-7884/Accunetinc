/** Product options and extra images: shared by forms (client) and actions (server). */
export type Attribute = { name: string; type: "color" | "text"; values: string[] };
export type GalleryImage = { url: string; publicId: string };

/** Server-side clean-up of the submitted JSON. */
export function parseAttributes(raw: string): Attribute[] {
  try {
    const list = JSON.parse(raw || "[]");
    if (!Array.isArray(list)) return [];
    return list
      .slice(0, 6)
      .map((a) => ({
        name: String(a?.name ?? "").trim().slice(0, 30),
        type: a?.type === "color" ? "color" : "text",
        values: (Array.isArray(a?.values) ? a.values : []).map((v: unknown) => String(v).trim().slice(0, 40)).filter((v: string) => (a?.type === "color" ? /^#[0-9a-f]{6}$/i.test(v) : v)).slice(0, 20),
      }))
      .filter((a) => a.name && a.values.length) as Attribute[];
  } catch {
    return [];
  }
}

export function parseGallery(raw: string): GalleryImage[] {
  try {
    const list = JSON.parse(raw || "[]");
    if (!Array.isArray(list)) return [];
    return list
      .map((g) => ({ url: String(g?.url ?? ""), publicId: String(g?.publicId ?? "").slice(0, 300) }))
      .filter((g) => g.url.startsWith("https://res.cloudinary.com/"))
      .slice(0, 2);
  } catch {
    return [];
  }
}

/** True when the database hasn't had the product options update yet (extra columns missing). */
export const missingOptionColumns = (e: { message?: string }) => /gallery|attributes/.test(e.message ?? "");

/** Same row without the newer columns, so saving still works on an older database. */
export function withoutOptions<T extends { gallery?: unknown; attributes?: unknown }>(row: T) {
  const copy = { ...row };
  delete copy.gallery;
  delete copy.attributes;
  return copy;
}
