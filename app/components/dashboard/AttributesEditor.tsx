"use client";

import { useState } from "react";
import I from "../ui/I";

import type { Attribute } from "../../lib/productOptions";
export type { Attribute };

const PRESETS: Attribute[] = [
  { name: "Color", type: "color", values: [] },
  { name: "Size", type: "text", values: [] },
  { name: "Variant", type: "text", values: [] },
  { name: "Storage", type: "text", values: [] },
];

function ValueAdder({ attr, onAdd }: { attr: Attribute; onAdd: (v: string) => void }) {
  const [text, setText] = useState("");
  const [color, setColor] = useState("#0033a0");
  const add = () => {
    if (attr.type === "color") return onAdd(color);
    text.split(",").map((t) => t.trim()).filter(Boolean).forEach(onAdd);
    setText("");
  };
  return attr.type === "color" ? (
    <div className="flex items-center gap-1.5">
      <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Pick a colour" className="h-8 w-10 cursor-pointer rounded-md border border-slate-200 bg-white p-0.5" />
      <button type="button" onClick={add} className="inline-flex h-8 items-center gap-1 rounded-md bg-brand-700 px-2.5 text-xs font-bold text-white hover:bg-brand-800"><I name="plus" size={13} />Add colour</button>
    </div>
  ) : (
    <div className="flex items-center gap-1.5">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
        placeholder={attr.name === "Size" ? "S, M, L or 13 inch" : "Type a value, Enter to add"}
        className="h-8 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-brand-600"
      />
      <button type="button" onClick={add} className="inline-flex h-8 items-center gap-1 rounded-md bg-brand-700 px-2.5 text-xs font-bold text-white hover:bg-brand-800"><I name="plus" size={13} />Add</button>
    </div>
  );
}

/** Product options such as Color (swatches), Size, Variant. Saved as JSON in a hidden "attributes" input. */
export default function AttributesEditor({ initial = [] }: { initial?: Attribute[] }) {
  const [attrs, setAttrs] = useState<Attribute[]>(initial);
  const [custom, setCustom] = useState("");
  const update = (i: number, a: Attribute) => setAttrs((list) => list.map((x, k) => (k === i ? a : x)));
  const remove = (i: number) => setAttrs((list) => list.filter((_, k) => k !== i));
  const addAttr = (a: Attribute) => {
    if (attrs.some((x) => x.name.toLowerCase() === a.name.toLowerCase())) return;
    setAttrs((list) => [...list, { ...a, values: [] }].slice(0, 6));
  };

  return (
    <div className="flex min-h-0 flex-col">
      <input type="hidden" name="attributes" value={JSON.stringify(attrs.filter((a) => a.name && a.values.length))} />
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600">Product options</span>
        <span className="text-[11px] text-slate-400">Colour, size, variants…</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.filter((p) => !attrs.some((a) => a.name === p.name)).map((p) => (
          <button key={p.name} type="button" onClick={() => addAttr(p)} className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-slate-300 px-2.5 text-xs font-semibold text-slate-600 hover:border-brand-600 hover:text-brand-700">
            <I name="plus" size={12} />{p.name}
          </button>
        ))}
        <div className="flex items-center">
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && custom.trim()) {
                e.preventDefault();
                addAttr({ name: custom.trim().slice(0, 30), type: "text", values: [] });
                setCustom("");
              }
            }}
            placeholder="Other heading + Enter"
            className="h-7 w-36 rounded-full border border-slate-200 px-2.5 text-xs outline-none focus:border-brand-600"
          />
        </div>
      </div>

      {attrs.length > 0 && (
        <div className="mt-2.5 max-h-56 space-y-2 overflow-y-auto pr-0.5">
          {attrs.map((a, i) => (
            <div key={a.name} className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
              <div className="mb-2 flex items-center gap-2">
                <p className="flex-1 text-sm font-semibold">{a.name}</p>
                <select value={a.type} onChange={(e) => update(i, { ...a, type: e.target.value as Attribute["type"], values: [] })} aria-label={`${a.name} type`} className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-xs">
                  <option value="text">Text values</option>
                  <option value="color">Colour swatches</option>
                </select>
                <button type="button" onClick={() => remove(i)} aria-label={`Remove ${a.name}`} className="grid h-7 w-7 place-items-center rounded-md text-red-500 hover:bg-red-50"><I name="trash" size={14} /></button>
              </div>
              {a.values.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {a.values.map((v) => (
                    <span key={v} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-0.5 pr-1 pl-1.5 text-xs font-medium">
                      {a.type === "color" && <span className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: v }} />}
                      {v}
                      <button type="button" onClick={() => update(i, { ...a, values: a.values.filter((x) => x !== v) })} aria-label={`Remove ${v}`} className="grid h-4 w-4 place-items-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-red-600"><I name="x" size={10} /></button>
                    </span>
                  ))}
                </div>
              )}
              <ValueAdder attr={a} onAdd={(v) => !a.values.includes(v) && update(i, { ...a, values: [...a.values, v].slice(0, 20) })} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

