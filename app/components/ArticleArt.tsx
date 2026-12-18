import type { Article } from "../lib/insights";

// Cover pictures for the IT Insights articles, drawn as lightweight inline SVG
// (a few KB, no image downloads). One scene per topic, in the brand colours.

const BG: Record<Article["category"], [string, string]> = {
  Troubleshooting: ["#0a9fe3", "#0033a0"],
  Security: ["#1e293b", "#0033a0"],
  "Google Workspace": ["#0f9d58", "#0a6b3d"],
  "Microsoft 365": ["#0033a0", "#001a5e"],
  Cloud: ["#38bdf8", "#0033a0"],
};

function SlowComputer() {
  return (
    <g>
      {/* laptop */}
      <rect x="120" y="70" width="230" height="150" rx="10" fill="#0f172a" />
      <rect x="130" y="80" width="210" height="130" rx="4" fill="#e0f2fe" />
      <path d="M95 226h280l-18 20H113z" fill="#cbd5e1" />
      {/* speed gauge on screen */}
      <path d="M180 180a55 55 0 0 1 110 0" fill="none" stroke="#cbd5e1" strokeWidth="14" strokeLinecap="round" />
      <path d="M180 180a55 55 0 0 1 62-54" fill="none" stroke="#22c55e" strokeWidth="14" strokeLinecap="round" />
      <path d="M235 180 268 140" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
      <circle cx="235" cy="180" r="8" fill="#0f172a" />
      <rect x="150" y="96" width="60" height="8" rx="4" fill="#94a3b8" />
      {/* rocket badge */}
      <circle cx="372" cy="78" r="34" fill="#ffc91f" />
      <path d="M372 54c10 8 14 22 10 36h-20c-4-14 0-28 10-36z" fill="#0f172a" />
      <circle cx="372" cy="72" r="5" fill="#ffc91f" />
      <path d="M362 90l-8 10h10zM382 90l8 10h-10z" fill="#0f172a" />
    </g>
  );
}

function Phishing() {
  return (
    <g>
      {/* envelope */}
      <rect x="110" y="85" width="220" height="140" rx="12" fill="#f8fafc" />
      <path d="M110 97l110 75 110-75" fill="none" stroke="#cbd5e1" strokeWidth="8" strokeLinejoin="round" />
      <rect x="140" y="190" width="70" height="8" rx="4" fill="#cbd5e1" />
      {/* hook */}
      <path d="M300 10v95a28 28 0 1 1-28-28" fill="none" stroke="#ffc91f" strokeWidth="9" strokeLinecap="round" />
      <path d="M272 77l-12-10 2 15z" fill="#ffc91f" />
      {/* warning shield */}
      <path d="M360 120l40 15v30c0 25-18 42-40 50-22-8-40-25-40-50v-30z" fill="#ef4444" />
      <rect x="356" y="140" width="8" height="34" rx="4" fill="#fff" />
      <circle cx="360" cy="186" r="5" fill="#fff" />
    </g>
  );
}

function Workspace() {
  return (
    <g>
      {/* old server box */}
      <rect x="70" y="95" width="110" height="130" rx="10" fill="#e2e8f0" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="84" y={110 + i * 36} width="82" height="24" rx="5" fill="#94a3b8" />
          <circle cx="152" cy={122 + i * 36} r="4" fill="#22c55e" />
        </g>
      ))}
      {/* moving arrow with envelopes */}
      <path d="M195 160h90" stroke="#fff" strokeWidth="6" strokeDasharray="10 10" strokeLinecap="round" />
      <path d="M282 146l20 14-20 14z" fill="#fff" />
      <rect x="215" y="120" width="44" height="30" rx="5" fill="#ffc91f" />
      <path d="M215 124l22 14 22-14" fill="none" stroke="#0f172a" strokeWidth="3" />
      {/* cloud */}
      <path d="M325 210h95a38 38 0 0 0 0-76 52 52 0 0 0-99 10 34 34 0 0 0 4 66z" fill="#fff" />
      <path d="M352 170l15 15 30-32" fill="none" stroke="#0f9d58" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Productivity() {
  return (
    <g>
      {/* two app windows side by side, joined by a choice arrow */}
      <rect x="70" y="70" width="150" height="130" rx="12" fill="#f8fafc" />
      <rect x="70" y="70" width="150" height="26" rx="12" fill="#e2e8f0" />
      <circle cx="145" cy="150" r="30" fill="none" stroke="#0f9d58" strokeWidth="10" />
      <path d="M145 120a30 30 0 0 1 30 30h-30z" fill="#0a9fe3" />
      <rect x="260" y="70" width="150" height="130" rx="12" fill="#f8fafc" />
      <rect x="260" y="70" width="150" height="26" rx="12" fill="#e2e8f0" />
      {[0, 1].map((r) =>
        [0, 1].map((c) => <rect key={`${r}${c}`} x={300 + c * 38} y={115 + r * 38} width="32" height="32" rx="4" fill={["#0a9fe3", "#22c55e", "#ffc91f", "#ef4444"][r * 2 + c]} />),
      )}
      <circle cx="240" cy="225" r="26" fill="#ffc91f" />
      <path d="M228 225l8 8 16-16" fill="none" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

const SCENES: Record<string, () => React.JSX.Element> = {
  "speed-up-a-slow-computer": SlowComputer,
  "spot-a-phishing-email": Phishing,
  "move-business-email-to-google-workspace": Workspace,
  "google-workspace-or-microsoft-365": Productivity,
};
const BY_CATEGORY: Record<Article["category"], () => React.JSX.Element> = {
  Troubleshooting: SlowComputer,
  Security: Phishing,
  "Google Workspace": Workspace,
  "Microsoft 365": Productivity,
  Cloud: Workspace,
};

export default function ArticleArt({ article, className = "" }: { article: Article; className?: string }) {
  const [from, to] = BG[article.category];
  const Scene = SCENES[article.slug] ?? BY_CATEGORY[article.category];
  const id = `art-${article.slug}`;
  return (
    <svg viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label={`Illustration for ${article.title}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill={`url(#${id})`} />
      <g fill="#fff" opacity="0.08">
        <circle cx="430" cy="40" r="90" />
        <circle cx="40" cy="250" r="70" />
      </g>
      <Scene />
    </svg>
  );
}
