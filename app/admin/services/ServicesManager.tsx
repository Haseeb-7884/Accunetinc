"use client";

import Link from "next/link";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { deleteService, saveService, setServiceActive } from "../../actions/admin";
import Modal, { AddButton, FieldError, btnCancel, btnPrimary, modalInput, modalLabel } from "../../components/dashboard/Modal";
import { Empty, Panel } from "../../components/dashboard/ui";
import ServiceIcon, { SERVICE_ICONS } from "../../components/ServiceIcon";
import { confirmDialog, toast } from "../../components/ui/toast";
import { timeAgo } from "../../lib/format";
import type { Service } from "../../lib/services";
import I from "../../components/ui/I";

export type TrackedService = Service & { enquiries: number; recent: number; open: number; last: string | null };

// The page header button and the list share one editor through this tiny event.
const OPEN_EVENT = "accunet:edit-service";
const openEditor = (s?: Service) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: s ?? null }));

export function AddServiceButton() {
  return <AddButton onClick={() => openEditor()}>Add service</AddButton>;
}

function Editor({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [icon, setIcon] = useState(service?.icon ?? "web");
  const [pending, start] = useTransition();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    f.set("icon", icon);
    start(async () => {
      const r = await saveService(f);
      if (r.ok) {
        toast.success(service ? "Service updated" : "Service added", r.message);
        onClose();
      } else {
        setErrors(r.fields ?? {});
        toast.error("Couldn't save service", r.error);
      }
    });
  }

  return (
    <Modal
      title={service ? `Edit ${service.title}` : "Add a service"}
      text="Shown in the Services section of the home page and in the contact form."
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btnCancel} onClick={onClose}><I name="x" />Cancel</button>
          <button type="submit" form="service-form" className={btnPrimary} disabled={pending}><I name="check" />{pending ? "Saving…" : service ? "Save changes" : "Add service"}</button>
        </>
      }
    >
      <form id="service-form" onSubmit={submit} noValidate className="grid gap-5 lg:grid-cols-[1fr_1fr_260px]">
        {service && <input type="hidden" name="id" value={service.id} />}
        <div className="space-y-4">
          <div>
            <label className={modalLabel} htmlFor="s-title">Service name *</label>
            <input id="s-title" name="title" defaultValue={service?.title} className={modalInput} placeholder="Managed IT Support" />
            <FieldError msg={errors.title} />
          </div>
          <div>
            <label className={modalLabel} htmlFor="s-summary">Short description *</label>
            <textarea id="s-summary" name="summary" rows={4} defaultValue={service?.summary} className={`${modalInput} h-auto py-2`} placeholder="One or two sentences about what you offer" />
            <FieldError msg={errors.summary} />
          </div>
          <div>
            <label className={modalLabel} htmlFor="s-points">Key points (one per line, up to 6)</label>
            <textarea id="s-points" name="points" rows={3} defaultValue={service?.points.join("\n")} className={`${modalInput} h-auto py-2`} placeholder={"24/7 monitoring\nOn-site visits"} />
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <p className={modalLabel}>Icon</p>
            <div className="grid grid-cols-5 gap-2">
              {SERVICE_ICONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setIcon(name)}
                  aria-label={name}
                  aria-pressed={icon === name}
                  className={`grid aspect-square place-items-center rounded-lg ring-1 transition ${icon === name ? "bg-brand-700 text-gold-400 ring-brand-700" : "bg-white text-slate-500 ring-slate-200 hover:text-brand-700 hover:ring-brand-600"}`}
                >
                  <ServiceIcon name={name} size={20} />
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={modalLabel} htmlFor="s-price">Price label</label>
              <input id="s-price" name="price_label" defaultValue={service?.price_label ?? ""} className={modalInput} placeholder="From $49/mo" />
            </div>
            <div>
              <label className={modalLabel} htmlFor="s-cta">Button text</label>
              <input id="s-cta" name="cta_label" defaultValue={service?.cta_label ?? ""} className={modalInput} placeholder="Get started" />
            </div>
          </div>
          <div>
            <label className={modalLabel} htmlFor="s-url">Button link</label>
            <input id="s-url" name="cta_url" defaultValue={service?.cta_url ?? ""} className={modalInput} placeholder="Leave blank to open the contact form" />
            <FieldError msg={errors.cta_url} />
          </div>
        </div>
        <div className="space-y-4 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
          <div>
            <label className={modalLabel} htmlFor="s-sort">Display order</label>
            <input id="s-sort" name="sort" inputMode="numeric" defaultValue={service?.sort ?? 100} className={modalInput} />
            <p className="mt-1 text-xs text-slate-500">Lower numbers show first.</p>
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-white p-3 ring-1 ring-slate-200">
            <input type="checkbox" name="active" defaultChecked={service?.active ?? true} className="mt-0.5 h-4 w-4 accent-brand-700" />
            <span className="text-sm">
              <span className="block font-semibold">Show on website</span>
              <span className="text-xs text-slate-500">Turn off to hide it without deleting.</span>
            </span>
          </label>
          <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
            <p className="text-xs font-semibold text-slate-500">Preview</p>
            <div className="mt-2 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-700 text-gold-500"><ServiceIcon name={icon} size={20} /></span>
              <span className="text-sm font-bold">{service?.title ?? "Your service"}</span>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function Row({ s }: { s: TrackedService }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => {
      const r = await fn();
      if (r.ok) toast.success(r.message ?? "Done");
      else toast.error("Something went wrong", r.error);
    });
  return (
    <tr className={`align-middle hover:bg-slate-50/60 ${pending ? "opacity-60" : ""}`}>
      <td className="px-5 py-3">
        <div className="flex items-center gap-3">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${s.active ? "bg-brand-700 text-gold-500" : "bg-slate-100 text-slate-400"}`}><ServiceIcon name={s.icon} size={20} /></span>
          <div className="min-w-0">
            <p className="font-semibold text-ink">{s.title}</p>
            <p className="max-w-md truncate text-xs text-slate-500">{s.summary}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3">
        <button
          onClick={() => run(() => setServiceActive(s.id, !s.active))}
          className={`relative h-6 w-11 rounded-full transition-colors ${s.active ? "bg-green-500" : "bg-slate-300"}`}
          aria-label={s.active ? "Hide from website" : "Show on website"}
          role="switch"
          aria-checked={s.active}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${s.active ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </td>
      <td className="px-3 py-3 text-right font-semibold">{s.enquiries}</td>
      <td className="px-3 py-3 text-right">{s.recent ? <span className="font-semibold text-brand-700">+{s.recent}</span> : <span className="text-slate-400">0</span>}</td>
      <td className="px-3 py-3 text-right">{s.open ? <Link href={`/admin/inbox?type=contact&q=${encodeURIComponent(s.title)}`} className="font-semibold text-gold-600 hover:underline">{s.open} open</Link> : <span className="text-slate-400">—</span>}</td>
      <td className="px-3 py-3 text-right text-xs text-slate-500">{s.last ? timeAgo(s.last) : "Never"}</td>
      <td className="px-5 py-3">
        <div className="flex justify-end gap-1.5">
          <button onClick={() => openEditor(s)} className="inline-flex items-center justify-center gap-1.5 h-8 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"><I name="edit" />Edit</button>
          <button
            onClick={async () => {
              const ok = await confirmDialog({ title: `Delete ${s.title}?`, text: "It will be removed from the website. Past enquiries stay in your inbox.", confirmText: "Delete", tone: "danger" });
              if (ok) run(() => deleteService(s.id));
            }}
            className="inline-flex items-center justify-center gap-1.5 h-8 rounded-lg border border-red-200 px-3 text-xs font-bold text-red-600 hover:bg-red-50"
          ><I name="trash" />
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}

function ServicesManager({ services }: { services: TrackedService[] }) {
  const [editing, setEditing] = useState<Service | null | undefined>(undefined);
  // Listen for "open editor" requests from the header button and rows.
  useListener(setEditing);

  return (
    <>
      {services.length ? (
        <Panel title="Website services">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Service</th>
                  <th className="px-3 py-3">Live</th>
                  <th className="px-3 py-3 text-right">Enquiries</th>
                  <th className="px-3 py-3 text-right">30 days</th>
                  <th className="px-3 py-3 text-right">Open</th>
                  <th className="px-3 py-3 text-right">Last</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((s) => <Row key={s.id} s={s} />)}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : (
        <Panel><Empty title="No services yet" text="Add your first service to show it on the website." /></Panel>
      )}
      {editing !== undefined && <Editor service={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}

function useListener(fn: (s: Service | null) => void) {
  useEffect(() => {
    const h = (e: Event) => fn((e as CustomEvent<Service | null>).detail);
    window.addEventListener(OPEN_EVENT, h);
    return () => window.removeEventListener(OPEN_EVENT, h);
  }, [fn]);
}

export default ServicesManager;
