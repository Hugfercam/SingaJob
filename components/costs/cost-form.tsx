"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/primitives";
import { saveCost } from "@/lib/costs/actions";

export function CostForm({ children, op, projectId, label }: {
  children: ReactNode;
  op: "rate" | "plan" | "expense" | "void";
  projectId?: string;
  label: string;
}) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const operation = useRef("");
  return (
    <form onSubmit={event => {
      event.preventDefault();
      if (pending) return;
      const form = event.currentTarget;
      const data = new FormData(form);
      data.set("op", op);
      if (projectId) data.set("projectId", projectId);
      if (op === "expense") {
        operation.current ||= crypto.randomUUID();
        data.set("id", operation.current);
      }
      setError("");
      setMessage("");
      start(async () => {
        try {
          const result = await saveCost(data);
          if (result.error) return setError(result.error);
          if (op === "expense") {
            operation.current = "";
            form.reset();
          }
          setMessage(op === "void" ? "Gasto anulado." : "Cambios guardados.");
        } catch {
          setError("Comprueba la conexión y recarga para confirmar el cambio.");
        }
      });
    }} onChange={() => { setMessage(""); setError(""); }}>
      <fieldset disabled={pending} className="grid min-w-0 gap-3 text-sm font-medium">
        {children}
        <Button type="submit" variant={op === "void" ? "danger" : "primary"} size="sm" className="justify-self-start">
          {pending ? "Guardando…" : label}
        </Button>
        {error && <p role="alert" className="text-danger">{error}</p>}
        {message && <p role="status" className="text-ok">{message}</p>}
      </fieldset>
    </form>
  );
}
