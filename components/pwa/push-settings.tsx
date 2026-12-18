"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { NoticeError, noticeMessage, noticeRequest } from "@/lib/notice-request";
import { device, runningAsApp } from "@/lib/pwa-install";
import { Button, Card } from "@/components/ui/primitives";

const descriptions = {
  loading: "Comprobando este dispositivo…",
  unavailable: "Este navegador no admite avisos del sistema. Puedes consultarlos en la campana.",
  install: "Para recibir avisos en iPhone o iPad, añade SignaJob a la pantalla de inicio y ábrela desde su icono.",
  denied: "Permite las notificaciones de SignaJob en los ajustes del dispositivo. La campana sigue disponible.",
  pending: "Falta configurar los avisos móviles en el servidor de SignaJob. Puedes consultar la campana.",
  offline: "Conéctate a internet para gestionar los avisos.",
  error: "No pudimos comprobar los avisos. Revisa la conexión y vuelve a intentarlo.",
  off: "Activa las notificaciones que has elegido para el móvil, incluso con la aplicación cerrada.",
  on: "Avisos activos en este dispositivo hasta que los desactives o termine tu sesión.",
  saving: "Actualizando los avisos…",
};
type State = keyof typeof descriptions;

async function request(owner: string, action: string, data = {}) {
  const response = await noticeRequest("/api/avisos/push", {
    method: "POST", signal: AbortSignal.timeout(20000),
    headers: { "Content-Type": "application/json", "X-SignaJob-Owner": owner },
    body: JSON.stringify({ action, ...data }),
  }, action === "status");
  return await response.json() as { active: boolean; publicKey: string | null };
}

async function readyWorker() {
  let timer: number | undefined;
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new NoticeError(
          "La aplicación aún no está lista para recibir avisos. Ciérrala y vuelve a abrirla con conexión."
        )), 15000);
      }),
    ]);
  } finally {
    window.clearTimeout(timer);
  }
}

export function PushSettings({ owner }: { owner: string }) {
  const [state, setState] = useState<State>("loading");
  const [detail, setDetail] = useState("");
  const key = useRef<string | null>(null);
  const version = useRef(0);
  const saving = useRef(false);

  const check = useCallback(async () => {
    if (saving.current) return;
    const token = ++version.current;
    if (device(navigator) === "ios" && !runningAsApp()) return setState("install");
    if (!("Notification" in window && "PushManager" in window && "serviceWorker" in navigator)) {
      return setState("unavailable");
    }
    if (!navigator.onLine) return setState("offline");
    if (Notification.permission === "denied") return setState("denied");
    try {
      const registration = await readyWorker();
      const subscription = await registration.pushManager.getSubscription();
      const result = await request(owner, "status", { endpoint: subscription?.endpoint });
      if (token !== version.current) return;
      key.current = result.publicKey;
      setState(result.active ? "on" : result.publicKey ? "off" : "pending");
    } catch (error) {
      if (token !== version.current) return;
      setDetail(noticeMessage(error, descriptions.error));
      setState("error");
    }
  }, [owner]);

  useEffect(() => {
    const generation = version;
    const run = () => { if (!document.hidden) void check(); };
    const timer = window.setTimeout(run, 0);
    window.addEventListener("online", run);
    window.addEventListener("offline", run);
    document.addEventListener("visibilitychange", run);
    return () => {
      generation.current++;
      window.clearTimeout(timer);
      window.removeEventListener("online", run);
      window.removeEventListener("offline", run);
      document.removeEventListener("visibilitychange", run);
    };
  }, [check]);

  async function toggle() {
    if (saving.current) return;
    saving.current = true;
    version.current++;
    setState("saving");
    try {
      if (state === "on") {
        await request(owner, "disable");
        const { pushManager } = await readyWorker();
        const subscription = await pushManager.getSubscription();
        await subscription?.unsubscribe();
        setState(key.current ? "off" : "pending");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return setState(permission === "denied" ? "denied" : "off");
      const { pushManager } = await readyWorker();
      const previous = await pushManager.getSubscription();
      const status = await request(owner, "status", { endpoint: previous?.endpoint });
      if (status.active) return setState("on");
      if (!status.publicKey) return setState("pending");
      // Renueva la suscripción del navegador si pertenecía a una sesión anterior.
      await previous?.unsubscribe();
      const subscription = await pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: status.publicKey,
      });
      await request(owner, "enable", { subscription, publicKey: status.publicKey });
      setState("on");
    } catch (error) {
      setDetail(noticeMessage(error, "El dispositivo no pudo actualizar la suscripción. Comprueba el permiso de notificaciones."));
      setState(Notification.permission === "denied" ? "denied" : "error");
    } finally {
      saving.current = false;
    }
  }

  return (
    <Card as="section" className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-brand-soft p-2 text-brand">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5">
            <path d="M5 10a7 7 0 0 1 14 0c0 4 2 5 2 7H3c0-2 2-3 2-7ZM10 20a2.3 2.3 0 0 0 4 0M3 4 1 7m20-3 2 3" />
          </svg>
        </span>
        <h3 className="font-semibold text-ink">Avisos en este dispositivo</h3>
      </div>
      <p role="status" className="text-sm leading-relaxed text-ink-soft">{state === "error" ? detail : descriptions[state]}</p>
      {(state === "on" || state === "off") && (
        <Button type="button" variant={state === "on" ? "secondary" : "primary"} onClick={toggle}>
          {state === "on" ? "Desactivar avisos" : "Activar avisos"}
        </Button>
      )}
      {state === "error" && <Button type="button" variant="secondary" onClick={() => { setState("loading"); void check(); }}>Reintentar</Button>}
    </Card>
  );
}
