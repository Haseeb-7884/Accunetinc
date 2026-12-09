import type { CSSProperties, ReactNode } from "react";
import Header from "./components/Header";
import ContactForm from "./components/ContactForm";
import Logo from "./components/Logo";
import ChatLauncher from "./components/chatbot/ChatLauncher";
import RemoteSupport from "./components/RemoteSupport";
import MapEmbed from "./components/MapEmbed";
import { ADDRESS, EMAIL, SITE } from "./lib/site";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;


function Icon({ children, size = 26 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

/** Angled divider, echoing the chevron section breaks on the original site. */
function Chevron({ className }: { className: string }) {
  return (
    <svg className={`block h-8 w-full sm:h-14 ${className}`} viewBox="0 0 1440 56" preserveAspectRatio="none" aria-hidden>
      <path d="M0 0h1440v8L720 56 0 8z" fill="currentColor" />
    </svg>
  );
}

function SectionHeading({ eyebrow, title, text, light = false }: { eyebrow: string; title: string; text?: string; light?: boolean }) {
  return (
    <div data-reveal className="mx-auto max-w-2xl text-center">
      <p className={`text-xs font-bold uppercase tracking-[0.2em] ${light ? "text-gold-500" : "text-brand-600"}`}>{eyebrow}</p>
      <h2 className={`mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl ${light ? "text-white" : "text-ink"}`}>{title}</h2>
      <span className="mx-auto mt-5 block h-1 w-14 rounded-full bg-gold-500" aria-hidden />
      {text && <p className={`mt-5 text-base leading-relaxed sm:text-lg ${light ? "text-white/75" : "text-slate-600"}`}>{text}</p>}
    </div>
  );
}

const services = [
  {
    title: "Website Development",
    text: "Brand-new builds and redesigns that look professional, load quickly and offer the latest functionality to your users.",
    points: ["Custom design & UX", "PHP, WordPress & Java", "Search engine optimization"],
    icon: (
      <Icon>
        <rect x="3" y="4" width="18" height="14" rx="2" />
        <path d="M3 8h18M8 21h8M12 18v3M9 12l-2 2 2 2M15 12l2 2-2 2" />
      </Icon>
    ),
  },
  {
    title: "Google Workspace",
    text: "Gmail, Docs, Drive and Calendar for business (formerly G Suite), with migration and support services included.",
    points: ["Professional email", "Data migration", "Admin & user support"],
    icon: (
      <Icon>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 7l9 6 9-6" />
      </Icon>
    ),
  },
  {
    title: "Cloud Computing",
    text: "Custom solutions and ongoing support for your environments on AWS, Google Cloud and Microsoft Azure.",
    points: ["AWS · Google Cloud · Azure", "Cloud migration", "DevOps & monitoring"],
    icon: (
      <Icon>
        <path d="M7 18a4.5 4.5 0 01-.6-8.96A6 6 0 0118 9.5a4 4 0 01-.5 8.5H7z" />
      </Icon>
    ),
  },
  {
    title: "VoIP Telephony",
    text: "Modern business phone systems that work from any desk or device, and reduce your phone bill by 50% or more.",
    points: ["Save 50% or more", "Smart call routing", "Desk, mobile & remote"],
    icon: (
      <Icon>
        <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
      </Icon>
    ),
  },
];

const stats = [
  { value: "2001", label: "Founded in Fremont, CA" },
  { value: "100%", label: "Project success rate" },
  { value: "50%+", label: "Typical VoIP savings" },
  { value: "US", label: "Full-time in-house team" },
];

const platforms = ["Google Workspace", "AWS", "Google Cloud", "Microsoft Azure", "WordPress", "Java"];

const steps = [
  { n: "01", title: "Discover", text: "We learn the long-term goals of your organization first. No packages, no guesswork." },
  { n: "02", title: "Plan", text: "We design a custom solution around those goals, with a clear scope, timeline and budget." },
  { n: "03", title: "Build", text: "Our full-time US team develops and migrates, keeping you informed at every step." },
  { n: "04", title: "Support", text: "After launch we stay with you to maintain, optimize and grow what we built together." },
];

const skills = [
  { name: "DevOps Engineering", level: 96 },
  { name: "Java Development", level: 95 },
  { name: "PHP & WordPress", level: 90 },
  { name: "jQuery & JavaScript", level: 88 },
];

const reasons = [
  { title: "Custom, not packaged", text: "Every solution is built for your goals." },
  { title: "Guaranteed success", text: "Our customers are our biggest reference." },
  { title: "Over two decades", text: "Serving businesses since 2001." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: SITE.name,
  url: SITE.url,
  email: SITE.email,
  description: SITE.description,
  foundingDate: SITE.foundingYear,
  address: {
    "@type": "PostalAddress",
    streetAddress: SITE.address.street,
    addressLocality: SITE.address.city,
    addressRegion: SITE.address.region,
    postalCode: SITE.address.postalCode,
    addressCountry: SITE.address.country,
  },
  areaServed: "US",
  knowsAbout: ["Web development", "Google Workspace", "Cloud computing", "VoIP telephony", "Remote IT support"],
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:text-ink">
        Skip to content
      </a>
      <Header />
      <ChatLauncher />

      <main id="main" className="flex-1">
        {/* Hero */}
        <section id="top" className="relative overflow-hidden bg-brand-700 text-white">
          <div className="bg-grid absolute inset-0" aria-hidden />
          <div className="absolute -top-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(closest-side,rgba(10,159,227,0.45),transparent)] sm:animate-drift sm:h-[36rem] sm:w-[36rem]" aria-hidden />
          <div className="absolute -bottom-48 -left-32 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(closest-side,rgba(0,15,61,0.6),transparent)]" aria-hidden />

          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pt-24 pb-20 max-sm:gap-8 sm:px-6 sm:pt-36 sm:pb-28 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:pt-44 lg:pb-36">
            <div className="text-left sm:text-center lg:text-left">
              <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] sm:px-3.5 sm:py-1.5 sm:text-[11px] font-bold uppercase tracking-[0.18em] text-gold-400 sm:text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-gold-500" /> Internet consulting since 2001
              </span>
              <h1 style={delay(100)} className="animate-fade-up mt-5 text-[2rem] font-extrabold leading-[1.15] tracking-tight sm:mt-6 sm:text-5xl lg:text-[3.6rem]">
                Technology built around <span className="text-gold-500">your</span> business goals
              </h1>
              <p style={delay(200)} className="animate-fade-up mt-4 max-w-xl text-[15px] leading-relaxed text-white/80 sm:mx-auto sm:mt-6 sm:text-lg lg:mx-0">
                Custom web development, Google Workspace, cloud computing and VoIP telephony, delivered by a small, capable US
                team that guarantees project success.
              </p>
              <div style={delay(300)} className="animate-fade-up mt-7 grid grid-cols-2 gap-3 sm:mt-9 sm:flex sm:justify-center lg:justify-start">
                <a href="#contact" className="rounded-md bg-gold-500 px-3 py-3.5 text-center text-[13px] font-bold uppercase tracking-wide text-brand-900 sm:px-7 sm:py-4 sm:text-sm sm:tracking-wider shadow-lg shadow-gold-500/25 transition hover:bg-gold-400">
                  Start a project
                </a>
                <a href="#services" className="rounded-md border border-white/35 px-3 py-3.5 text-center text-[13px] font-bold uppercase tracking-wide text-white sm:px-7 sm:py-4 sm:text-sm sm:tracking-wider transition hover:bg-white/10">
                  Our services
                </a>
              </div>
              <ul style={delay(400)} className="animate-fade-up mt-6 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-white/75 sm:mt-10 sm:justify-center sm:gap-x-6 sm:gap-y-2 sm:text-sm lg:justify-start">
                {reasons.map((r) => (
                  <li key={r.title} className="flex items-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffc91f" strokeWidth="3" aria-hidden><path d="M5 12l5 5L20 7" /></svg>
                    {r.title}
                  </li>
                ))}
              </ul>
            </div>

            {/* Phones: compact 2x2 service grid, all four visible on the first screen */}
            <nav style={delay(400)} className="animate-fade-up sm:hidden" aria-label="Our services">
              <ul className="grid grid-cols-2 gap-2.5">
                {services.map((s, i) => (
                  <li key={s.title}>
                    <a
                      href="#services"
                      className={`flex h-full flex-col gap-2.5 rounded-xl border p-3.5 transition active:scale-[0.98] ${
                        i === 0 ? "border-gold-500 bg-gold-500 text-brand-900" : "border-white/15 bg-white/[0.08] text-white"
                      }`}
                    >
                      <span
                        className={`grid h-9 w-9 place-items-center rounded-lg [&_svg]:h-5 [&_svg]:w-5 ${
                          i === 0 ? "bg-brand-900 text-gold-500" : "bg-white/10 text-gold-400"
                        }`}
                      >
                        {s.icon}
                      </span>
                      <span className="text-[13px] font-bold leading-tight">{s.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Tablets and up: floating service tiles */}
            <div style={delay(250)} className="animate-fade-up relative mx-auto hidden w-full max-w-md sm:block lg:max-w-none" aria-hidden>
              <div className="animate-float grid grid-cols-2 gap-3 sm:gap-4">
                {services.map((s, i) => (
                  <div
                    key={s.title}
                    className={`rounded-2xl border border-white/15 p-4 sm:p-6 ${
                      i === 1 ? "bg-gold-500 text-brand-900" : "bg-white/10 text-white"
                    } ${i % 2 === 1 ? "translate-y-6" : ""}`}
                  >
                    <div className={`grid h-11 w-11 place-items-center rounded-xl sm:h-12 sm:w-12 ${i === 1 ? "bg-brand-900 text-gold-500" : "bg-white/15 text-gold-400"}`}>
                      {s.icon}
                    </div>
                    <p className="mt-4 text-sm font-bold sm:text-base">{s.title}</p>
                    <p className={`mt-1 hidden text-xs sm:block ${i === 1 ? "text-brand-900/75" : "text-white/65"}`}>{s.points[0]}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <Chevron className="relative text-white max-sm:hidden" />
        </section>

        {/* Stats */}
        <section className="relative z-10 -mt-12 px-5 sm:-mt-16 sm:px-6 lg:px-8">
          <div data-reveal className="mx-auto grid max-w-6xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-xl shadow-brand-950/10 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="bg-white px-4 py-6 text-center sm:px-6 sm:py-8">
                <p className="text-2xl font-extrabold text-brand-700 sm:text-4xl">{s.value}</p>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Platforms */}
        <section className="px-5 pt-14 sm:px-6 lg:px-8" aria-label="Platforms we work with">
          <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Platforms we work with</p>
          <ul data-reveal className="mx-auto mt-6 flex max-w-5xl flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:gap-x-12">
            {platforms.map((p) => (
              <li key={p} className="text-base font-bold text-slate-400 sm:text-lg">{p}</li>
            ))}
          </ul>
        </section>

        {/* Services */}
        <section id="services" className="py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="What we do"
              title="Solutions tailored to you, never off the shelf"
              text="We don't offer packages. Each solution starts with understanding your organization's long-term goals, then uses modern technology to reach them."
            />

            <div className="mt-12 grid gap-5 sm:mt-16 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              {services.map((s, i) => (
                <div key={s.title} data-reveal style={delay(i * 100)} className="flex">
                <article
                  className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-brand-600/40 hover:shadow-xl hover:shadow-brand-700/10 sm:p-7"
                >
                  <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gold-500 transition-transform duration-300 group-hover:scale-x-100" aria-hidden />
                  <div className="grid h-14 w-14 place-items-center rounded-xl bg-brand-700 text-gold-500">{s.icon}</div>
                  <h3 className="mt-6 text-lg font-bold">{s.title}</h3>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{s.text}</p>
                  <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-5">
                    {s.points.map((p) => (
                      <li key={p} className="flex items-center gap-2.5 text-sm font-medium text-ink/85">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0033a0" strokeWidth="3" aria-hidden><path d="M5 12l5 5L20 7" /></svg>
                        {p}
                      </li>
                    ))}
                  </ul>
                </article>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Process */}
        <section id="process" className="relative bg-brand-800 text-white">
          <Chevron className="rotate-180 text-white" />
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-6 sm:py-24 lg:px-8">
            <SectionHeading eyebrow="How we work" title="From your goals to a finished solution" light />
            <ol className="relative mt-12 grid gap-5 sm:mt-16 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              <span className="absolute top-8 right-[12%] left-[12%] hidden h-px bg-white/15 lg:block" aria-hidden />
              {steps.map((s, i) => (
                <li key={s.n} data-reveal style={delay(i * 120)} className="group relative rounded-2xl border border-white/10 bg-brand-900/60 p-6 transition-colors duration-300 hover:border-gold-500/40 sm:p-7">
                  <span className="grid h-16 w-16 place-items-center rounded-full border-2 border-gold-500 bg-brand-800 transition duration-300 group-hover:bg-gold-500 group-hover:text-brand-900 text-xl font-extrabold text-gold-500">{s.n}</span>
                  <h3 className="mt-5 text-lg font-bold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/70">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
          <Chevron className="text-brand-800 bg-white" />
        </section>

        {/* About + skills */}
        <section id="about" className="py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
            <div data-reveal>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">Who we are</p>
              <h2 className="mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">A small team with big capability</h2>
              <span className="mt-5 block h-1 w-14 rounded-full bg-gold-500" aria-hidden />
              <p className="mt-6 text-base leading-relaxed text-slate-600 sm:text-lg">
                Accunet Inc. is an internet consulting company founded in 2001, with full-time staff in our US office in Fremont,
                California. We provide web design, application development, search engine optimization and IT services.
              </p>
              <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
                We take on projects from clients committed to building high-end web solutions, and our valued customers are our
                biggest reference.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {reasons.map((r) => (
                  <div key={r.title} className="rounded-xl border border-slate-200 p-4">
                    <p className="text-sm font-bold text-brand-700">{r.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{r.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div data-reveal style={delay(150)} className="rounded-3xl bg-brand-700 p-7 text-white shadow-2xl shadow-brand-700/25 sm:p-10">
              <h3 className="text-xl font-bold">Our core skills</h3>
              <p className="mt-1 text-sm text-white/65">What our in-house team does every day</p>
              <ul className="mt-8 space-y-6">
                {skills.map((s) => (
                  <li key={s.name}>
                    <div className="flex justify-between text-sm font-semibold">
                      <span>{s.name}</span>
                      <span className="text-gold-500">{s.level}%</span>
                    </div>
                    <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={s.level} aria-valuemin={0} aria-valuemax={100} aria-label={s.name}>
                      <div className="grow-bar h-full rounded-full bg-gold-500" style={{ width: `${s.level}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <RemoteSupport />

        {/* Careers */}
        <section id="careers" className="px-5 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div data-reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gold-500 px-6 py-12 sm:px-14 sm:py-14">
            <div className="animate-drift absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold-400" aria-hidden />
            <div className="absolute -bottom-24 right-32 h-48 w-48 rounded-full bg-gold-600/40" aria-hidden />
            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-900/70">Careers</p>
                <h2 className="mt-2 text-[1.75rem] font-extrabold tracking-tight text-brand-900 sm:text-4xl">We&apos;re hiring</h2>
                <p className="mt-3 max-w-xl text-brand-900/80">
                  DevOps engineers, Java developers and web specialists: if you want to build great things with a close-knit team, we&apos;d love to hear from you.
                </p>
              </div>
              <a href="#contact" className="w-full shrink-0 rounded-md bg-brand-900 px-8 py-4 text-center text-sm font-bold uppercase tracking-wider text-white transition hover:bg-brand-800 md:w-auto">
                Join us
              </a>
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="relative overflow-hidden bg-sky-500">
          <Chevron className="text-white" />
          <div className="absolute inset-0 top-8 bg-gradient-to-br from-sky-500 via-sky-500 to-brand-700 sm:top-14" aria-hidden />
          <div className="relative mx-auto grid max-w-7xl gap-10 px-5 pt-14 pb-20 sm:px-6 sm:pb-28 lg:grid-cols-5 lg:gap-12 lg:px-8">
            <div data-reveal className="text-white lg:col-span-2">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">Contact us</p>
              <h2 className="mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">Let&apos;s talk about what&apos;s next</h2>
              <p className="mt-4 text-base text-white/85 sm:text-lg">
                Whether you&apos;re looking to start a new project or to further your career, we&apos;d love to hear from you.
              </p>

              <dl className="mt-8 space-y-5">
                <div className="flex gap-4">
                  <dt className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15">
                    <span className="sr-only">Address</span>
                    <Icon size={20}><path d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></Icon>
                  </dt>
                  <dd className="pt-2.5 font-medium">{ADDRESS}</dd>
                </div>
                <div className="flex gap-4">
                  <dt className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15">
                    <span className="sr-only">Email</span>
                    <Icon size={20}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></Icon>
                  </dt>
                  <dd className="pt-2.5 font-medium break-all">
                    <a href={`mailto:${EMAIL}`} className="hover:text-gold-400">{EMAIL}</a>
                  </dd>
                </div>
              </dl>

              <div className="mt-8 overflow-hidden rounded-2xl border-4 border-white/20 bg-white/10 shadow-xl">
                <MapEmbed address={ADDRESS} />
              </div>
            </div>

            <div data-reveal style={delay(150)} className="lg:col-span-3">
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-brand-950 text-white/65">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="lg:col-span-2">
            <a href="#top" aria-label="Back to top"><Logo /></a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed">
              Internet consulting since 2001: web development, Google Workspace, cloud computing and VoIP telephony for businesses
              that want technology built around their goals.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Services</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {services.map((s) => (
                <li key={s.title}><a href="#services" className="hover:text-gold-400">{s.title}</a></li>
              ))}
              <li><a href="#remote-support" className="hover:text-gold-400">Remote IT Support</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Get in touch</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>{ADDRESS}</li>
              <li><a href={`mailto:${EMAIL}`} className="hover:text-gold-400">{EMAIL}</a></li>
              <li><a href="#careers" className="hover:text-gold-400">Careers</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-7xl px-5 py-6 text-center text-xs sm:px-6 lg:px-8">© 2004–2018 Accunet Inc. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
}
