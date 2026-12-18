/** Small stroke icons for buttons: <I name="save" />. Inherits the text colour. */
const P: Record<string, string> = {
  plus: "M12 5v14M5 12h14",
  save: "M5 3h11l3 3v15H5zM8 3v5h7M8 21v-7h8v7",
  check: "M5 12l5 5L20 7",
  trash: "M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3",
  x: "M6 6l12 12M18 6L6 18",
  edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  approve: "M9 12l2 2 4-4M12 3a9 9 0 100 18 9 9 0 000-18z",
  ban: "M5.6 5.6l12.8 12.8M12 3a9 9 0 100 18 9 9 0 000-18z",
  pause: "M10 9v6M14 9v6M12 3a9 9 0 100 18 9 9 0 000-18z",
  play: "M10 8l6 4-6 4zM12 3a9 9 0 100 18 9 9 0 000-18z",
  money: "M12 3v18M17 7H9.5a3 3 0 000 6h5a3 3 0 010 6H6",
  refresh: "M20 11a8 8 0 10-2.3 5.7M20 4v7h-7",
  star: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z",
  copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  send: "M4 12l16-8-6 16-3-7zM11 13l9-9",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5",
  file: "M6 3h9l4 4v14H6zM14 3v5h5",
  select: "M4 4h16v16H4zM8 12l3 3 5-6",
  archive: "M3 5h18v4H3zM5 9v11h14V9M10 13h4",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 018 0v4",
  logout: "M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 17l5-5-5-5M15 12H3",
  arrow: "M5 12h14M13 6l6 6-6 6",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  clock: "M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z",
  back: "M19 12H5M11 6l-6 6 6 6",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z",
  filter: "M4 5h16l-6 8v6l-4-2v-4z",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
};

export default function I({ name, size = 16, className = "" }: { name: keyof typeof P | string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${className}`}>
      <path d={P[name] ?? P.arrow} />
    </svg>
  );
}
