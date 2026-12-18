/**
 * Office map, shown straight away. `loading="lazy"` makes the browser fetch Google Maps
 * only when the visitor scrolls near it, so it doesn't slow down the top of the page.
 * The embed has its own "Open in Maps" link.
 */
export default function MapEmbed({ address }: { address: string }) {
  const q = encodeURIComponent(address);

  return (
    <iframe
      title="Map of the Accunet Inc. office"
      src={`https://www.google.com/maps?q=${q}&output=embed`}
      className="block h-56 w-full bg-brand-800/40 sm:h-64"
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      allowFullScreen
    />
  );
}
