"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/primitives";
import { outcomes, readOnce, validReference, type CheckOptions, type CheckInput } from "@/lib/work-orders/site-check";

export function SitePrompt({ workOrderId, owner, start, options, onClose, onConfirm }: {
  workOrderId: string; owner: string; start: boolean; options: CheckOptions;
  onClose: () => void; onConfirm: (check: CheckInput) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const attempt = useRef(0);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState<CheckInput | null>(null);
  const [message, setMessage] = useState("");
  const action = start ? "Iniciar parte" : "Cerrar parte";

  useEffect(() => {
    const node = dialog.current;
    const generation = attempt;
    node?.showModal();
    return () => { generation.current++; node?.close(); };
  }, []);

  function skipped(): CheckInput {
    return { result: "UNVERIFIED", revision: options.revision, referenceAt: null, occurredAt: Date.now() };
  }

  function confirm(check: CheckInput) {
    const now = Date.now();
    if (check.result !== "UNVERIFIED" && now - check.occurredAt > 30000) {
      setReading(skipped());
      setMessage("La lectura ha caducado. Puedes continuar sin GPS o volver al parte.");
      return;
    }
    onConfirm({ ...check, occurredAt: now });
  }

  async function checkOnce() {
    const token = ++attempt.current;
    setBusy(true);
    const check = skipped();
    try {
      if (document.hidden || !navigator.onLine) throw new Error();
      const response = await fetch("/api/partes/" + workOrderId + "/verificacion?moment=" + (start ? "START" : "END"), {
        headers: { "X-SignaJob-Owner": owner }, cache: "no-store", signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) throw new Error();
      const { revision, reference } = await response.json();
      if (token !== attempt.current) return;
      if (document.hidden || !navigator.onLine) throw new Error();
      const referenceAt = reference?.referenceAt;
      if (revision !== options.revision || !validReference(reference) || !Number.isSafeInteger(referenceAt)) {
        setMessage("Falta una referencia vigente o ha cambiado la política. No se ha consultado el GPS.");
      } else {
        check.referenceAt = referenceAt;
        check.occurredAt = Date.now();
        check.result = await readOnce(reference);
        if (token !== attempt.current) return;
        if (check.result === "UNVERIFIED") setMessage("No se obtuvo una posición. Puedes continuar.");
      }
    } catch {
      if (token !== attempt.current) return;
      setMessage("No se pudo consultar la obra. Puedes continuar sin GPS.");
    }
    setReading(check);
    setBusy(false);
  }

  return (
    <dialog ref={dialog} onCancel={onClose} aria-labelledby="check-title"
      className="m-auto w-[min(92vw,26rem)] rounded-card bg-surface p-5 text-ink backdrop:bg-brand/60">
      <h2 id="check-title" className="font-display text-2xl font-bold text-brand">{action}</h2>
      <p className="mt-3 text-sm leading-relaxed">Puedes comparar la posición del móvil con la obra una sola vez.
        El cálculo se hace aquí. No se envían tus coordenadas.</p>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        Tú y la oficina podréis consultar el resultado y la hora durante {options.days} {options.days === 1 ? "día" : "días"}.
        Puedes solicitar una revisión desde el parte.
      </p>
      <div role="status" className="my-3 text-sm">
        {busy && "Comprobando…"}
        {reading && <strong className="block rounded-control bg-brand-soft p-3">{outcomes[reading.result]}</strong>}
        {message && <p className="mt-2">{message}</p>}
      </div>
      <div className="flex flex-col gap-2">
        {reading ? (
          <Button type="button" onClick={() => confirm(reading)}>{action}</Button>
        ) : (
          <Button type="button" disabled={busy} onClick={checkOnce}>Comprobar una vez</Button>
        )}
        {reading?.result !== "UNVERIFIED" && (
          <Button type="button" variant="secondary" onClick={() => { attempt.current++; onConfirm(skipped()); }}>
            {action} sin GPS
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={onClose}>Volver al parte</Button>
      </div>
    </dialog>
  );
}
