"use client";

import { useEffect, useState } from "react";
import { Button, Card } from "@/components/ui/primitives";
import { policyFields, type SiteDraft } from "@/lib/site-policy";

const endpoint = "/api/empresa/geolocalizacion";
type Policy = { draft: SiteDraft; revision: number };
const input = "mt-1 block w-full min-w-0 rounded-control border border-control bg-paper px-3 py-2 text-base font-normal text-ink";
const hints = {
  purpose: "¿Qué problema se busca resolver y por qué no basta con el parte firmado?",
  basis: "Indica la base revisada con asesoría y qué trabajos requieren la medida.",
  alternative: "Describe el equipo de empresa o el proceso manual disponible.",
  risk: "Valora el riesgo para la plantilla y si procede realizar una evaluación de impacto.",
  retention: "Justifica la duración y explica quién comprobará el borrado.",
  information: "Incluye el medio, el momento y los destinatarios de la comunicación previa.",
  contact: "Indica un canal corporativo para consultas y correcciones.",
};

export function SitePolicyForm({ owner }: { owner: string }) {
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    let disposed = false;
    async function load() {
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal: controller.signal,
          headers: { "X-SignaJob-Owner": owner } });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!disposed) setPolicy(data);
      } catch {
        if (!disposed) setMessage("No se pudo cargar el borrador. Revisa la conexión y tu sesión.");
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void load();
    return () => { disposed = true; controller.abort(); window.clearTimeout(timeout); };
  }, [owner, attempt]);

  if (!policy) return (
    <Card className="p-4">
      <p role="status">{message || "Cargando la política…"}</p>
      {message && <Button className="mt-3" onClick={() => {
        setMessage("");
        setAttempt(attempt + 1);
      }}>Reintentar</Button>}
    </Card>
  );

  const { draft, revision } = policy;
  function edit(changes: Partial<SiteDraft>) {
    setPolicy({ revision, draft: { ...draft, ...changes } });
    setDirty(true);
    setMessage("");
  }

  async function save() {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(endpoint, { method: "PUT",
        headers: { "Content-Type": "application/json", "X-SignaJob-Owner": owner },
        body: JSON.stringify({ draft, revision }), signal: AbortSignal.timeout(12000) });
      if (response.status === 409) {
        setMessage("El borrador ha cambiado. Conserva tus cambios y recarga para comparar las versiones.");
        return;
      }
      if (!response.ok) throw new Error();
      const saved = await response.json();
      setPolicy({ draft, revision: saved.revision });
      setDirty(false);
      setMessage("Borrador guardado. La verificación sigue desactivada.");
    } catch {
      setMessage("No se pudo confirmar el guardado. Revisa la conexión y tu sesión antes de salir.");
    } finally {
      setSaving(false);
    }
  }

  function field(key: keyof typeof policyFields) {
    return (
      <label key={key} className="block text-sm font-semibold text-ink">
        {policyFields[key]}
        <span className="mt-1 block font-normal text-ink-soft">{hints[key]}</span>
        <textarea className={input} rows={2} maxLength={1200} value={draft[key]}
          onChange={event => edit({ [key]: event.target.value })} />
      </label>
    );
  }

  return (
    <form autoComplete="off" onSubmit={event => { event.preventDefault(); void save(); }}>
      <fieldset disabled={saving} className="flex min-w-0 flex-col gap-4">
        <legend className="sr-only">Borrador de política de geolocalización</legend>
        <Card className="flex flex-col gap-3 p-4 sm:p-5">
          <h2 className="font-display text-xl font-bold text-brand">Qué se propone comprobar</h2>
          <p className="text-sm leading-relaxed text-ink-soft">Elige los momentos que valorarás con asesoría.
            El trabajo podrá continuar sin GPS. Jornada queda fuera de esta política.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["start", "end"] as const).map(key => (
              <label key={key} className="tap flex cursor-pointer items-center gap-3 rounded-control border border-line p-3 text-sm font-medium has-checked:bg-brand-soft">
                <input type="checkbox" className="size-5 accent-brand" checked={draft[key]}
                  onChange={event => edit({ [key]: event.target.checked })} />
                {key === "start" ? "Al iniciar el parte" : "Al cerrar el parte"}
              </label>
            ))}
          </div>
          <p className="rounded-control bg-brand-soft p-3 text-sm leading-relaxed text-brand">
            La propuesta compara la posición con la obra en el dispositivo. Solo se conservarían
            el resultado y la hora vinculados al parte y al trabajador. Sin recorridos ni seguimiento en segundo plano.
          </p>
        </Card>
        <Card className="flex flex-col gap-4 p-4 sm:p-5">
          <h2 className="font-display text-xl font-bold text-brand">Justificación y garantías</h2>
          <p className="text-sm text-ink-soft">Solo administración puede consultar este borrador.
            No incluyas nombres, ubicaciones ni incidencias personales.</p>
          {field("purpose")}{field("basis")}{field("alternative")}{field("risk")}
        </Card>
        <Card className="flex flex-col gap-4 p-4 sm:p-5">
          <h2 className="font-display text-xl font-bold text-brand">Conservación y derechos</h2>
          <p className="text-sm text-ink-soft">
            Cada resultado deja de estar disponible al vencer su plazo. Los accesos caducan a los 30 días
            o antes si vence el resultado. Guardar este borrador no cambia los plazos anteriores
            ni activa el borrado automático.
          </p>
          <label className="text-sm font-semibold text-ink">
            Plazo propuesto para los resultados, en días
            <input type="number" min={1} max={9999} step={1} className={input} value={draft.days ?? ""}
              onChange={event => edit({ days: event.target.value ? Number(event.target.value) : null })} />
          </label>
          {field("retention")}{field("information")}{field("contact")}
          <p className="text-sm leading-relaxed text-ink-soft">
            Antes de activar la medida, revisa su legalidad y comunica su alcance y los derechos de la plantilla.
            El permiso del navegador no sustituye este proceso. Un resultado impreciso requiere revisión humana.
          </p>
        </Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft" role="status">{message || (dirty ? "Cambios sin guardar" :
            revision ? "Borrador guardado · Versión " + revision : "Borrador sin guardar")}</p>
          <Button type="submit" className="w-full sm:w-auto" disabled={!dirty || saving}>
            {saving ? "Guardando…" : "Guardar borrador"}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
