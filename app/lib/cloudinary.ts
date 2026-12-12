/** Cloudinary delivery URL with automatic format/quality and a width limit (keeps images light). */
export function cldImage(url: string | null | undefined, width = 600) {
  if (!url) return null;
  return url.includes("/image/upload/") ? url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`) : url;
}
