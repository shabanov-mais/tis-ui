import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";
import { API_URL, getToken } from "./api";
import {
  showChatMessageBrowserNotification,
  showNotificationCreatedBrowserNotification,
} from "./browserNotifications";

/**
 * SignalR realtime servisi. Tək connection bütün tətbiqə xidmət edir;
 * komponentlər hadisələrə abunə olub unmount-da abunəliyi ləğv edirlər.
 * Əlaqə uğursuz olarsa tətbiq REST ilə işləməyə davam edir — sadəcə
 * push-lar çatmayacaq. Yenidən qoşulanda komponentlər snapshot yeniləyir.
 */

export const REALTIME_EVENTS = [
  "NotificationCreated",
  "NotificationUpdated",
  "NotificationDeleted",
  "NotificationsCleared",
  "TaskChanged",
  "ChatMessageChanged",
  "AnnouncementChanged",
  "PresenceChanged",
] as const;

export type RealtimeEventName = (typeof REALTIME_EVENTS)[number];

export interface TaskChangedPayload {
  taskId: string;
  action: string;
  actorId: string;
}

export interface ChatMessageChangedPayload {
  action: string;
  message?: unknown;
  fromLogin: string;
  toLogin: string;
}

export interface AnnouncementChangedPayload {
  action: string;
  announcementId: string;
  announcement?: unknown;
}

type Handler = (payload: unknown) => void;

const handlers = new Map<string, Set<Handler>>();
const reconnectHandlers = new Set<() => void>();

let connection: HubConnection | null = null;
let startPromise: Promise<void> | null = null;

const hubUrl = () => `${API_URL.replace(/\/api\/?$/, "")}/hubs/realtime`;

function emit(event: string, payload: unknown) {
  handlers.get(event)?.forEach((handler) => {
    try {
      handler(payload);
    } catch {
      // Bir handler-in xətası digərlərini bloklamamalıdır.
    }
  });

  // Pəncərə arkada olanda Windows toast-ı göstər (icazə verilibsə).
  try {
    if (event === "NotificationCreated") {
      showNotificationCreatedBrowserNotification(payload);
    } else if (event === "ChatMessageChanged") {
      showChatMessageBrowserNotification(payload);
    }
  } catch {
    // ignore
  }
}

function buildConnection(): HubConnection {
  const conn = new HubConnectionBuilder()
    .withUrl(hubUrl(), {
      // Brauzer WebSocket-i Authorization header göndərə bilmir;
      // SignalR tokeni access_token query parametri kimi ötürür
      // (backend yalnız /hubs yolu üçün bunu qəbul edir).
      accessTokenFactory: () => getToken() ?? "",
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
    .configureLogging(LogLevel.Warning)
    .build();

  for (const event of REALTIME_EVENTS) {
    conn.on(event, (payload: unknown) => emit(event, payload));
  }

  conn.onreconnected(() => {
    reconnectHandlers.forEach((handler) => {
      try {
        handler();
      } catch {
        // ignore
      }
    });
  });

  return conn;
}

export async function startRealtime(): Promise<void> {
  if (connection && connection.state !== HubConnectionState.Disconnected) {
    return startPromise ?? Promise.resolve();
  }
  if (startPromise) return startPromise;
  if (!getToken()) return;

  connection = buildConnection();
  startPromise = connection
    .start()
    .then(() => undefined)
    .catch((error) => {
      console.warn("[realtime] qoşulmaq alınmadı, REST rejimində davam olunur:", error);
    })
    .finally(() => {
      startPromise = null;
    });

  return startPromise;
}

export async function stopRealtime(): Promise<void> {
  const conn = connection;
  connection = null;
  startPromise = null;
  if (conn) {
    try {
      await conn.stop();
    } catch {
      // ignore
    }
  }
}

export function onRealtimeEvent<T = unknown>(
  event: RealtimeEventName,
  handler: (payload: T) => void,
): () => void {
  let set = handlers.get(event);
  if (!set) {
    set = new Set();
    handlers.set(event, set);
  }
  set.add(handler as unknown as Handler);
  return () => {
    set.delete(handler as unknown as Handler);
  };
}

export function onRealtimeReconnect(handler: () => void): () => void {
  reconnectHandlers.add(handler);
  return () => {
    reconnectHandlers.delete(handler);
  };
}
