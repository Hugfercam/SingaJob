"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { buttonClass, controlClass } from "@/components/ui/primitives";
import { saveDeal } from "@/lib/clients/deals";
import { groupDeals, stageLabels, stages, type Deal, type Pipeline } from "@/lib/clients/pipeline";
import { formatCents } from "@/lib/work-orders/money";

const tones = {
  POTENTIAL: "border-control", CONTACTED: "border-brand", QUOTED: "border-accent",
  NEGOTIATING: "border-warn", WON: "border-ok", LOST: "border-danger",
};

export function PipelineBoard(data: Pipeline) {
  const { deals, clients, quotes } = data;
  const columns = groupDeals(data);
  const open = columns.filter(c => c.open);
  const [filter, setFilter] = useState("");
  const [draft, setDraft] = useState<Deal | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [target, setTarget] = useState("");
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const dragging = useRef<Deal | null>(null);
  const linked = new Set(deals.filter(d => d.id !== draft?.id).map(d => d.quoteId));

  function show(deal?: Deal) {
    setEditing(!!deal);
    setError("");
    setMessage("");
    setDraft(deal ?? {
      id: crypto.randomUUID(), stage: stages.find(s => s === filter) ?? "POTENTIAL",
      clientId: "", quoteId: null, version: 0, title: "", estimateCents: null,
    });
    dialog.current?.showModal();
  }

  function submit(deal: Deal, form: FormData, operation: "create" | "edit" | "move") {
    if (pending) return;
    form.set("operation", operation);
    form.set("id", deal.id);
    form.set("version", String(deal.version));
    form.set("stage", deal.stage);
    setError("");
    setMessage("");
    start(async () => {
      try {
        const result = await saveDeal(form);
        if (result.error) return setError(result.error);
        dialog.current?.close();
        setDraft(null);
        if (filter) setFilter(deal.stage);
        setMessage(deal.title + " · " + stageLabels[deal.stage]);
      } catch {
        setError("No se pudo confirmar el cambio. Comprueba la conexión y actualiza antes de repetirlo.");
      }
    });
  }

  return (
    <div className="@container flex min-w-0 flex-col gap-5 wrap-anywhere">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/clientes/comercial" className="tap inline-flex items-center text-sm font-semibold text-brand hover:underline">‹ Panel comercial</Link>
          <h1 className="font-display text-3xl font-bold text-brand @xl:text-4xl">Embudo de ventas</h1>
        </div>
        {clients.length ? <button className={buttonClass({})} disabled={pending} onClick={() => show()}>+ Nueva oportunidad</button>
          : <Link className={buttonClass({})} href="/clientes/nuevo">+ Nuevo cliente</Link>}
      </header>
      <section aria-label="Resumen del embudo" className="grid gap-4 rounded-card bg-brand p-panel text-paper shadow-card @xl:grid-cols-2 @xl:p-6">
        <div>
          <p className="text-sm font-semibold text-accent-light">Valor en curso · IVA incluido</p>
          <p className="tabular mt-1 font-display text-3xl font-bold">{formatCents(open.reduce((n, c) => n + c.total, 0))}</p>
          <p className="mt-1 text-sm">Solo oportunidades abiertas con importe</p>
        </div>
        <div className="grid grid-cols-3 items-center gap-2 border-t border-paper/30 pt-3 @xl:border-t-0 @xl:border-l @xl:pt-0 @xl:pl-5">
          {[["Abiertas", open.reduce((n, c) => n + c.cards.length, 0)], ["Ganadas", columns.find(c => c.stage === "WON")?.cards.length],
            ["Perdidas", columns.find(c => c.stage === "LOST")?.cards.length]].map(([label, count]) => (
            <div key={label} className="text-sm"><strong className="block font-display text-2xl">{count}</strong>{label}</div>
          ))}
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose flex-1 basis-64 text-sm text-ink-soft">
          {!clients.length ? "Crea tu primer cliente para abrir una oportunidad." : !deals.length
            ? "Crea una oportunidad por obra. Puedes vincular un presupuesto ahora o más adelante."
            : "Arrastra una tarjeta o pulsa Editar para cambiar de etapa. El cliente y el presupuesto conservan su estado."}
        </p>
        <select aria-label="Filtrar por etapa" value={filter} onChange={e => setFilter(e.target.value)}
          className={controlClass + " max-w-full @xl:max-w-60"}>
          <option value="">Todas las etapas</option>
          {columns.map(c => <option key={c.stage} value={c.stage}>{stageLabels[c.stage]} ({c.cards.length})</option>)}
        </select>
      </div>
      <p role="status" className="text-sm font-semibold text-ok empty:hidden">{pending ? "Guardando…" : message}</p>
      {!draft && error && <p role="alert" className="text-danger">{error}</p>}
      <div className="grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3">
        {columns.filter(c => !filter || filter === c.stage).map(({ stage, cards, total }) => (
          <section key={stage} aria-label={stageLabels[stage]}
            className={`min-w-0 rounded-card border-t-4 p-3 ${tones[stage]} ${target === stage ? "bg-brand-soft ring-2 ring-brand" : "bg-line/40"} ${filter ? "col-span-full" : ""}`}
            onDragOver={e => {
              if (dragging.current && dragging.current.stage !== stage) {
                e.preventDefault();
                setTarget(stage);
              }
            }}
            onDragLeave={e => { if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setTarget(""); }}
            onDrop={e => {
              e.preventDefault();
              const deal = dragging.current;
              dragging.current = null;
              setTarget("");
              if (deal && deal.stage !== stage) submit({ ...deal, stage }, new FormData(), "move");
            }}>
            <h2 className="flex items-center justify-between gap-2 font-semibold text-brand">
              {stageLabels[stage]} <span className="rounded-full bg-surface px-2 text-sm">{cards.length}</span>
            </h2>
            <p className="tabular mb-3 mt-1 font-display text-xl font-bold text-brand">{formatCents(total)}</p>
            {!cards.length && <p className="rounded-control border border-dashed border-control p-3 text-center text-sm text-ink-soft">Sin oportunidades</p>}
            <ul className="grid gap-3">
              {cards.map(d => (
                <li key={d.id} id={`oportunidad-${d.id}`} draggable={!pending}
                  className="min-w-0 cursor-grab scroll-mt-32 rounded-control bg-surface p-3 shadow-card target:ring-2 target:ring-brand"
                  onDragStart={e => {
                    dragging.current = d;
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", d.id);
                  }}
                  onDragEnd={() => { dragging.current = null; setTarget(""); }}>
                  <Link draggable={false} href={`/clientes/${d.clientId}`} className="text-sm font-medium text-ink-soft hover:underline">{d.name}</Link>
                  <h3 className="mt-1 font-semibold text-brand">{d.title}</h3>
                  <p className="tabular mt-2 font-semibold">{d.cents === null ? "Sin estimar" : formatCents(d.cents)}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-line pt-2">
                    {d.quote ? <Link draggable={false} href={`/presupuestos/${d.quote.id}`} className="tap inline-flex items-center text-sm font-semibold text-brand underline">{d.quote.number}</Link>
                      : <span className="text-xs text-ink-soft">Sin presupuesto</span>}
                    <button disabled={pending} className={buttonClass({ variant: "secondary", size: "sm" })}
                      aria-label={`Editar ${d.title} y cambiar etapa`} onClick={() => show(d)}>Editar</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <dialog ref={dialog} aria-labelledby="deal-title" className="m-auto max-h-[90dvh] w-[min(32rem,94vw)] rounded-card bg-surface text-ink shadow-card backdrop:bg-black/50"
        onCancel={e => { if (pending) e.preventDefault(); }}
        onClose={() => { setDraft(null); setError(""); }}>
        {draft && <form key={draft.id} className="flex flex-col gap-4 p-panel" onSubmit={e => {
          e.preventDefault();
          submit(draft, new FormData(e.currentTarget), editing ? "edit" : "create");
        }}>
          <h2 id="deal-title" className="font-display text-2xl font-bold text-brand">{editing ? "Editar oportunidad" : "Nueva oportunidad"}</h2>
          <fieldset className="flex min-w-0 flex-col gap-3" disabled={pending}>
            <label>Cliente
              <select className={controlClass} name="clientId" required value={draft.clientId}
                onChange={e => setDraft({ ...draft, clientId: e.target.value, quoteId: null })}>
                <option value="">Selecciona un cliente</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Oportunidad
              <input className={controlClass} name="title" required maxLength={120} placeholder="Reforma de cocina"
                value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} />
            </label>
            <label>Etapa
              <select className={controlClass} name="stage" value={draft.stage}
                onChange={e => setDraft({ ...draft, stage: e.target.value as Deal["stage"] })}>
                {stages.map(s => <option key={s} value={s}>{stageLabels[s]}</option>)}
              </select>
            </label>
            <label>Presupuesto del cliente
              <select className={controlClass} name="quoteId" disabled={!draft.clientId} value={draft.quoteId ?? ""}
                onChange={e => setDraft({ ...draft, quoteId: e.target.value || null })}>
                <option value="">Sin vincular</option>
                {quotes.filter(q => q.clientId === draft.clientId && !linked.has(q.id)).map(q =>
                  <option key={q.id} value={q.id}>{q.number} · {q.title} · {formatCents(q.totalCents)}</option>)}
              </select>
            </label>
            <label>Estimación con IVA (€)
              <input className={controlClass} inputMode="decimal" name="estimate" placeholder="Opcional"
                defaultValue={draft.estimateCents === null ? "" : (draft.estimateCents / 100).toFixed(2).replace(".", ",")} />
            </label>
            <p className="text-sm text-ink-soft">Si vinculas un presupuesto, su total sustituye a la estimación en el tablero. Cambiar de etapa no modifica el documento.</p>
            {error && <p role="alert" className="text-danger">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className={buttonClass({ variant: "secondary" })} onClick={() => dialog.current?.close()}>Cancelar</button>
              <button className={buttonClass({})}>{pending ? "Guardando…" : "Guardar"}</button>
            </div>
          </fieldset>
        </form>}
      </dialog>
    </div>
  );
}
