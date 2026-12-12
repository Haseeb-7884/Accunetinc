import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageTitle, Panel } from "../../components/dashboard/ui";
import { requireAdmin } from "../../lib/auth";
import { SITE } from "../../lib/site";
import { cloudinaryStatus, supabaseStatus, type Check } from "../../lib/systemStatus";
import SystemActions from "./SystemActions";
import MediaLibrary from "./MediaLibrary";
import { createClient } from "../../lib/supabase/server";
import I from "../../components/ui/I";

export const metadata: Metadata = { title: "Site management" };

const bytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : n < 1073741824 ? `${(n / 1048576).toFixed(1)} MB` : `${(n / 1073741824).toFixed(2)} GB`);

function Status({ ok, text }: { ok: boolean; text: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${ok ? "bg-green-500/10 text-green-700 ring-green-500/20" : "bg-red-500/10 text-red-600 ring-red-500/20"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-green-500" : "bg-red-500"}`} aria-hidden />
      {text}
    </span>
  );
}

function ServiceHeader({ name, text, logo, ok, latency, link }: { name: string; text: string; logo: ReactNode; ok: boolean; latency: number; link: string }) {
  return (
    <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 py-4">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-50 ring-1 ring-slate-200">{logo}</span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-ink">{name}</p>
        <p className="text-sm text-slate-500">{text}</p>
      </div>
      <div className="flex items-center gap-3">
        {ok && <span className="text-xs text-slate-500">{latency} ms</span>}
        <Status ok={ok} text={ok ? "Connected" : "Not connected"} />
        <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"><I name="external" size={14} />Open dashboard</a>
      </div>
    </div>
  );
}

function EnvList({ items }: { items: Check[] }) {
  return (
    <dl className="divide-y divide-slate-100">
      {items.map((c) => (
        <div key={c.label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
          <dt className="text-slate-500">{c.label}</dt>
          <dd className="flex min-w-0 items-center gap-2 font-medium">
            <span className="truncate font-mono text-xs">{c.detail}</span>
            <span className={c.ok ? "text-green-600" : "text-red-500"} aria-label={c.ok ? "OK" : "Missing"}>{c.ok ? "✓" : "✕"}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Metric({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-extrabold text-ink">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

export default async function SystemPage() {
  await requireAdmin();
  const db = await createClient();
  const [sb, cl, used] = await Promise.all([supabaseStatus(), cloudinaryStatus(), db.from("products").select("title, image_public_id").not("image_public_id", "is", null)]);
  const usage = Object.fromEntries((used.data ?? []).map((p) => [p.image_public_id as string, p.title as string]));
  const sbProject = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host.split(".")[0] : "";
  const allOk = sb.connected && !sb.error && cl.connected;

  return (
    <div className="space-y-6">
      <PageTitle title="Site management" text="Live status of the database and media services that power the website." action={<SystemActions />} />

      <div className={`flex items-center gap-3 rounded-xl px-5 py-4 ring-1 ${allOk ? "bg-green-50 ring-green-200" : "bg-amber-50 ring-amber-200"}`}>
        <span className={`h-2.5 w-2.5 rounded-full ${allOk ? "bg-green-500" : "bg-amber-500"}`} aria-hidden />
        <p className="text-sm font-semibold text-ink">{allOk ? "All systems working normally." : "Something needs attention. See the details below."}</p>
        <span className="ml-auto text-xs text-slate-500">Site: {SITE.url}</span>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
      {/* Supabase */}
      <Panel>
        <ServiceHeader
          name="Supabase"
          text="Database, logins and form submissions"
          ok={sb.connected}
          latency={sb.latency}
          link={sbProject ? `https://supabase.com/dashboard/project/${sbProject}` : "https://supabase.com/dashboard"}
          logo={<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path fill="#3ECF8E" d="M13.5 22c-.6.7-1.7.3-1.7-.6V14H3.7c-1.3 0-2-1.5-1.2-2.5L10.5 2c.6-.7 1.7-.3 1.7.6V10h8.1c1.3 0 2 1.5 1.2 2.5z" /></svg>}
        />
        <div className="grid gap-6 p-5 md:grid-cols-5 xl:grid-cols-1 2xl:grid-cols-5">
          <div className="md:col-span-2 xl:col-span-1 2xl:col-span-2">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Configuration</p>
            <EnvList items={sb.env} />
          </div>
          <div className="md:col-span-3 xl:col-span-1 2xl:col-span-3">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Tables</p>
            {sb.tables.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {sb.tables.map((t) => (
                  <div key={t.name} className="rounded-xl p-3 ring-1 ring-slate-200">
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-xs text-slate-500">{t.name}</p>
                      <span className={`h-2 w-2 rounded-full ${t.ok ? "bg-green-500" : "bg-red-500"}`} title={t.error} />
                    </div>
                    <p className="mt-1 text-lg font-bold">{t.ok ? t.count.toLocaleString() : "Error"}</p>
                    <p className="text-xs text-slate-400">{t.ok ? "rows" : "check permissions"}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No connection.</p>
            )}
            {sb.users && (
              <div className="mt-4 grid grid-cols-3 gap-3">
                <Metric label="Logins" value={sb.users.total} />
                <Metric label="Admins" value={sb.users.admins} />
                <Metric label="Vendors" value={sb.users.vendors} />
              </div>
            )}
            {sb.error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{sb.error}. If tables show an error, run <code className="font-mono">supabase/schema.sql</code> again in the SQL editor.</p>}
          </div>
        </div>
      </Panel>

      {/* Cloudinary */}
      <Panel>
        <ServiceHeader
          name="Cloudinary"
          text="Product images and media delivery"
          ok={cl.connected}
          latency={cl.latency}
          link="https://console.cloudinary.com/"
          logo={<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path fill="#3448C5" d="M18.5 10.1A6.5 6.5 0 006.1 8.6 4.8 4.8 0 006.5 18h11.6a4 4 0 00.4-7.9z" /></svg>}
        />
        <div className="grid gap-6 p-5 md:grid-cols-5 xl:grid-cols-1 2xl:grid-cols-5">
          <div className="md:col-span-2 xl:col-span-1 2xl:col-span-2">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Configuration</p>
            <EnvList items={cl.env} />
          </div>
          <div className="md:col-span-3 xl:col-span-1 2xl:col-span-3">
            {cl.usage ? (
              <>
                <div className="mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <p className="font-semibold">Monthly credits <span className="ml-1 rounded bg-brand-50 px-1.5 py-0.5 text-xs font-bold text-brand-700">{cl.usage.plan} plan</span></p>
                    <p className="text-slate-500">{cl.usage.credits.used.toFixed(2)} / {cl.usage.credits.limit} used</p>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${cl.usage.credits.percent > 80 ? "bg-red-500" : "bg-brand-600"}`} style={{ width: `${Math.max(1, Math.min(100, cl.usage.credits.percent))}%` }} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Metric label="Images" value={cl.usage.resources.toLocaleString()} />
                  <Metric label="Storage" value={bytes(cl.usage.storage)} />
                  <Metric label="Bandwidth" value={bytes(cl.usage.bandwidth)} sub="this month" />
                  <Metric label="Transforms" value={cl.usage.transformations.toLocaleString()} />
                </div>
              </>
            ) : (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{cl.error}</p>
            )}
          </div>
        </div>
      </Panel>
      </div>

      {cl.connected && (
        <Panel title="Media library" action={<span className="text-xs text-slate-500">Cloudinary folder: <span className="font-mono">{cl.folder}</span></span>}>
          <MediaLibrary assets={cl.assets} usage={usage} folder={cl.folder} />
        </Panel>
      )}
    </div>
  );
}
