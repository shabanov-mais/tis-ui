/**
 * Browser (Windows) bildirişləri — Notifications API üzərində.
 *
 * Qeydlər:
 * - İcazə yalnız istifadəçi klikindən sonra istənilə bilər
 *   (NotificationCenter-dəki düymə), ona görə burada avtomatik yoxlanılır.
 * - Bildiriş pəncərə fokusda və görünür olanda göstərilmir — istifadəçi
 *   onsuz da tətbiqin içindəki yenilikləri görür. Pəncərə arkada/minimize
 *   olanda Windows toast-ı çıxır.
 * - Service Worker varsa showNotification istifadə olunur (klik
 *   handler-i SW-dədir), yoxsa birbaşa Notification constructor-ı.
 */

import {
  localizeRawTaskStatuses,
  parseShortTaskNotification,
  rewriteLegacyTaskStatusMessage,
  stripTaskMarkerSuffix,
} from "./notificationMessage";

export type BrowserNotificationPermission = NotificationPermission | "unsupported";

export interface BrowserNotificationOptions {
  title: string;
  body?: string;
  tag?: string;
  icon?: string;
  url?: string;
  /** true olarsa pəncərə fokusda olsa belə göstər (test/logout təsdiqi üçün). */
  force?: boolean;
}

const DEFAULT_ICON = "/tis-icon.png";

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getBrowserNotificationPermission(): BrowserNotificationPermission {
  if (!isBrowserNotificationSupported()) return "unsupported";
  return Notification.permission;
}

/** Yalnız istifadəçi gesture-context-də (klik) çağırılmalıdır. */
export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (!isBrowserNotificationSupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

let serviceWorkerRegistration: Promise<ServiceWorkerRegistration | null> | null = null;

export function registerBrowserNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!serviceWorkerRegistration) {
    serviceWorkerRegistration = (async () => {
      if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
      try {
        return await navigator.serviceWorker.register("/sw.js");
      } catch (error) {
        console.warn("[browser-notifications] Service Worker qeydiyyatı alınmadı:", error);
        return null;
      }
    })();
  }
  return serviceWorkerRegistration;
}

async function getServiceWorkerRegistrationWithTimeout(
  timeoutMs = 2000,
): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;

  const registered = await registerBrowserNotificationServiceWorker();
  if (registered) return registered;

  // Qeydiyyat mövcuddur amma hələ aktiv deyilsə ready gözləyirik (timeout ilə).
  return Promise.race([
    navigator.serviceWorker.ready.catch(() => null),
    new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs)),
  ]);
}

export async function showBrowserNotification(
  options: BrowserNotificationOptions,
): Promise<boolean> {
  if (!isBrowserNotificationSupported() || Notification.permission !== "granted") {
    return false;
  }

  if (!options.force && document.visibilityState === "visible" && document.hasFocus()) {
    return false;
  }

  const notificationOptions: NotificationOptions = {
    body: options.body,
    tag: options.tag,
    icon: options.icon ?? DEFAULT_ICON,
    data: { url: options.url ?? "/" },
  };

  try {
    const registration = await getServiceWorkerRegistrationWithTimeout();
    if (registration) {
      await registration.showNotification(options.title, notificationOptions);
      return true;
    }
    new Notification(options.title, notificationOptions);
    return true;
  } catch {
    try {
      new Notification(options.title, notificationOptions);
      return true;
    } catch {
      return false;
    }
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function str(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.length > 0) return value;
  }
  return "";
}

function currentLogin(): string {
  try {
    const raw = localStorage.getItem("currentUser");
    if (!raw) return "";
    const user = JSON.parse(raw) as Record<string, unknown>;
    return str(user.login, user.username, user.Login, user.Username);
  } catch {
    return "";
  }
}

export function showNotificationCreatedBrowserNotification(payload: unknown): void {
  const n = asRecord(payload);
  const rawBody = str(n.message, n.Message);
  const short = parseShortTaskNotification(
    str(n.type, n.Type) || undefined,
    rawBody,
  );
  void showBrowserNotification({
    title: str(n.title, n.Title) || "Yeni bildiriş",
    body: short
      ? `${short.taskTitle}: ${short.shortStatus}`
      : localizeRawTaskStatuses(rewriteLegacyTaskStatusMessage(rawBody)),
    tag: (() => {
      const id = str(n.id, n.Id);
      return id ? `notification-${id}` : undefined;
    })(),
  }).catch(() => {});
}

export function showChatMessageBrowserNotification(payload: unknown): void {
  const p = asRecord(payload);
  if (str(p.action, p.Action) !== "created") return;

  const message = asRecord(p.message ?? p.Message);
  const senderLogin = str(message.senderLogin, message.SenderLogin, p.fromLogin, p.FromLogin);
  if (!senderLogin || senderLogin === currentLogin()) return;

  const text = stripTaskMarkerSuffix(str(message.text, message.Text));
  void showBrowserNotification({
    title: str(message.senderName, message.SenderName) || senderLogin,
    body: text.length > 120 ? `${text.slice(0, 120)}…` : text,
    tag: `chat-${senderLogin}`,
  }).catch(() => {});
}
