type PromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type InstallState = "manual" | "ready" | "working" | "accepted" | "dismissed" | "error" | "installed";
export const displayMode = "(display-mode: standalone), (display-mode: window-controls-overlay)";

export function device(nav: Pick<Navigator, "userAgent" | "platform" | "maxTouchPoints">) {
  if (/iPhone|iPad|iPod/.test(nav.userAgent) ||
      (nav.platform === "MacIntel" && nav.maxTouchPoints > 1)) return "ios";
  return /Android/i.test(nav.userAgent) ? "android" : "desktop";
}

export function runningAsApp() {
  return window.matchMedia(displayMode).matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

// Solo en memoria durante la vida del documento. El evento nativo se consume una vez.
export function createInstallStore() {
  let pending: PromptEvent | null = null;
  let state: InstallState = "manual";
  const listeners = new Set<() => void>();

  function publish(value: InstallState) {
    state = value;
    listeners.forEach(listener => listener());
  }

  function offer(event: Event) {
    if (!("prompt" in event) || typeof event.prompt !== "function") return;
    event.preventDefault();
    pending = event as PromptEvent;
    publish("ready");
  }

  function installed() {
    pending = null;
    publish("installed");
  }

  return {
    listen(target: EventTarget) {
      target.addEventListener("beforeinstallprompt", offer);
      target.addEventListener("appinstalled", installed);
      return () => {
        target.removeEventListener("beforeinstallprompt", offer);
        target.removeEventListener("appinstalled", installed);
      };
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    snapshot: () => state,
    async request() {
      const current = pending;
      if (!current) return;
      pending = null;
      publish("working");
      try {
        await current.prompt();
        const choice = await current.userChoice;
        if (state === "working") publish(choice.outcome === "accepted" ? "accepted" : "dismissed");
      } catch {
        if (state === "working") publish("error");
      }
    },
  };
}

export const installStore = createInstallStore();
