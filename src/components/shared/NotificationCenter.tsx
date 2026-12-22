import { useCallback, useEffect, useState } from "react";
import {
  FaBell,
  FaBellSlash,
  FaCheck,
  FaEyeSlash,
  FaTimes,
  FaTrash,
} from "react-icons/fa";
import { notificationsAPI } from "../../services/api";
import {
  localizeRawTaskStatuses,
  parseShortTaskNotification,
  rewriteLegacyTaskStatusMessage,
} from "../../services/notificationMessage";
import { appAlert, appConfirm } from "../../services/dialogService";
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  showBrowserNotification,
  type BrowserNotificationPermission,
} from "../../services/browserNotifications";
import {
  onRealtimeEvent,
  onRealtimeReconnect,
  type RealtimeEventName,
} from "../../services/realtime";
import "./NotificationCenter.css";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  relatedEntityType?: string;
  relatedEntityId?: string;
}

interface NotificationCenterProps {
  className?: string;
}

function NotificationCenter({ className }: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [isClearing, setIsClearing] = useState(false);
  const [browserPermission, setBrowserPermission] =
    useState<BrowserNotificationPermission>(() => getBrowserNotificationPermission());

  const refreshUnreadCount = useCallback(async () => {
    try {
      setUnreadCount(await notificationsAPI.getUnreadCount());
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Bildiriş sayı yüklənmədi.",
      );
    }
  }, []);

  const loadNotifications = useCallback(
    async (showLoading = true) => {
      if (showLoading) setIsLoading(true);
      try {
        const [items, count] = await Promise.all([
          notificationsAPI.getAll(unreadOnly),
          notificationsAPI.getUnreadCount(),
        ]);
        setNotifications(items as NotificationItem[]);
        setUnreadCount(count);
        setError("");
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Bildirişləri yükləmək mümkün olmadı.",
        );
      } finally {
        if (showLoading) setIsLoading(false);
      }
    },
    [unreadOnly],
  );

  const NOTIFICATION_EVENTS: RealtimeEventName[] = [
    "NotificationCreated",
    "NotificationUpdated",
    "NotificationDeleted",
    "NotificationsCleared",
  ];

  useEffect(() => {
    void refreshUnreadCount();
    const offs = NOTIFICATION_EVENTS.map((event) =>
      onRealtimeEvent(event, () => {
        void refreshUnreadCount();
      }),
    );
    const offReconnect = onRealtimeReconnect(() => {
      void refreshUnreadCount();
    });
    return () => {
      offs.forEach((off) => off());
      offReconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshUnreadCount]);

  useEffect(() => {
    if (!isOpen) return;

    void loadNotifications();
    const offs = NOTIFICATION_EVENTS.map((event) =>
      onRealtimeEvent(event, () => {
        void loadNotifications(false);
      }),
    );
    const offReconnect = onRealtimeReconnect(() => {
      void loadNotifications(false);
    });
    return () => {
      offs.forEach((off) => off());
      offReconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, loadNotifications]);

  const setBusy = (id: string, busy: boolean) => {
    setBusyIds((current) => {
      const next = new Set(current);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const toggleReadState = async (notification: NotificationItem) => {
    setBusy(notification.id, true);
    setError("");
    try {
      const updated = notification.isRead
        ? await notificationsAPI.markUnread(notification.id)
        : await notificationsAPI.markRead(notification.id);
      setNotifications((current) =>
        unreadOnly && updated.isRead
          ? current.filter((item) => item.id !== notification.id)
          : current.map((item) =>
              item.id === notification.id ? updated : item,
            ),
      );
      setUnreadCount((count) =>
        Math.max(0, count + (updated.isRead ? -1 : 1)),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Bildirişin statusu dəyişdirilmədi.",
      );
    } finally {
      setBusy(notification.id, false);
    }
  };

  const deleteNotification = async (notification: NotificationItem) => {
    setBusy(notification.id, true);
    setError("");
    try {
      await notificationsAPI.delete(notification.id);
      setNotifications((current) =>
        current.filter((item) => item.id !== notification.id),
      );
      if (!notification.isRead) {
        setUnreadCount((count) => Math.max(0, count - 1));
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Bildirişi silmək mümkün olmadı.",
      );
    } finally {
      setBusy(notification.id, false);
    }
  };

  const clearAll = async () => {
    if (!(await appConfirm("Bütün bildirişlər silinsin?"))) {
      return;
    }

    setIsClearing(true);
    setError("");
    try {
      await notificationsAPI.clearAll();
      setNotifications([]);
      setUnreadCount(0);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Bildirişləri təmizləmək mümkün olmadı.",
      );
    } finally {
      setIsClearing(false);
    }
  };

  const handleBrowserNotificationToggle = async () => {
    // Bu funksiya düymə klikindən çağırıldığı üçün brauzer icazə sorğusunu göstərəcək
    const permission = await requestBrowserNotificationPermission();
    setBrowserPermission(permission);

    if (permission === "granted") {
      await showBrowserNotification({
        title: "TİS",
        body: "Windows bildirişləri açıqdır. Yeni bildirişlər burada görünəcək.",
        tag: "browser-notification-test",
        force: true,
      });
    } else if (permission === "denied") {
      await appAlert(
        "Windows bildirişləri bloklanıb. Açmaq üçün brauzerin sayt tənzimləmələrindən bildiriş icazəsini aktiv edin.",
      );
    } else if (permission === "unsupported") {
      await appAlert("Bu brauzer Windows bildirişlərini dəstəkləmir.");
    }
  };

  const browserNotificationLabel =
    browserPermission === "granted"
      ? "Windows açıqdır"
      : browserPermission === "denied"
        ? "Windows bloklanıb"
        : browserPermission === "unsupported"
          ? "Dəstəklənmir"
          : "Windows bildirişi";

  const formatCreatedAt = (value: string) => {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? ""
      : date.toLocaleString("az-AZ");
  };

  const openRelatedTask = (notification: NotificationItem) => {
    if (!notification.isRead) void toggleReadState(notification);
    setIsOpen(false);
    window.dispatchEvent(
      new CustomEvent("tis:open-task", {
        detail: {
          taskId: notification.relatedEntityId,
          entityType: notification.relatedEntityType,
        },
      }),
    );
  };

  const renderMessage = (notification: NotificationItem) => {
    const rawMessage = notification.message || "";

    // Qısa lakonik forma: link statusa yox, tapşırıq başlığına qoyulur,
    // status yanında adi mətn kimi qalır ("task 2: İcradadır").
    const short = parseShortTaskNotification(notification.type, rawMessage);
    if (short) {
      return (
        <p className="notification-message">
          {notification.relatedEntityId ? (
            <button
              type="button"
              className="notification-task-link"
              title={short.taskTitle}
              onClick={() => openRelatedTask(notification)}
            >
              {short.taskTitle}
            </button>
          ) : (
            <span className="notification-message-prefix">{short.taskTitle}</span>
          )}
          <span className="notification-message-status">{`: ${short.shortStatus}`}</span>
        </p>
      );
    }
    const isTaskStatusNotification =
      notification.type === "task_status" ||
      notification.relatedEntityType === "task" ||
      notification.relatedEntityType === "subtask";
    // Köhnə bazadakı xam format ("task 2: Completed") göstərilərkən çevrilir.
    const message = isTaskStatusNotification
      ? rewriteLegacyTaskStatusMessage(rawMessage)
      : rawMessage;
    const separatorIndex = message.indexOf(": ");
    const isTaskNotification =
      (notification.relatedEntityType === "task" ||
        notification.relatedEntityType === "subtask") &&
      Boolean(notification.relatedEntityId) &&
      separatorIndex > 0;

    if (!isTaskNotification) {
      // Elan/çat kimi sərbəst mətnlərə toxunulmur; yalnız status
      // bildirişində xam status sözü qala bilməz.
      const displayMessage =
        notification.type === "task_status"
          ? localizeRawTaskStatuses(message)
          : message;
      return <p className="notification-message">{displayMessage}</p>;
    }

    // Cümə prefiksindəki xam status tərcümə olunur; tapşırıq başlığı
    // (link mətni) olduğu kimi qalır.
    const prefix = localizeRawTaskStatuses(message.slice(0, separatorIndex + 2));
    const taskTitle = message.slice(separatorIndex + 2);

    return (
      <p className="notification-message">
        <span className="notification-message-prefix">{prefix}</span>{" "}
        <button
          type="button"
          className="notification-task-link"
          title={taskTitle}
          onClick={() => openRelatedTask(notification)}
        >
          {taskTitle}
        </button>
      </p>
    );
  };

  return (
    <div className={`notification-center${className ? ` ${className}` : ""}`}>
      <button
        type="button"
        className="notification-bell"
        onClick={() => {
          setBrowserPermission(getBrowserNotificationPermission());
          setIsOpen((open) => !open);
        }}
        aria-label={`Bildirişlər${unreadCount > 0 ? `, ${unreadCount} oxunmamış` : ""}`}
        aria-expanded={isOpen}
        title="Bildirişlər"
      >
        <FaBell />
        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          className="notification-panel"
          role="dialog"
          aria-label="Bildirişlər"
        >
          <header className="notification-panel-header">
            <div>
              <h2>Bildirişlər</h2>
              <span>{unreadCount} oxunmamış</span>
            </div>
            <div className="notification-panel-header-actions">
              <button
                type="button"
                className="notification-browser-permission"
                onClick={() => void handleBrowserNotificationToggle()}
                disabled={browserPermission === "unsupported"}
                title={
                  browserPermission === "granted"
                    ? "Windows bildirişləri açıqdır — klikləyin, test bildirişi göndərilsin"
                    : "Windows-da toast bildirişləri aç"
                }
              >
                {browserPermission === "denied" ? <FaBellSlash /> : <FaBell />}
                {browserNotificationLabel}
              </button>
              <button
                type="button"
                className="notification-clear-all"
                onClick={clearAll}
                disabled={isClearing}
              >
                <FaTrash />
                Hamısını sil
              </button>
              <button
                type="button"
                className="notification-close"
                onClick={() => setIsOpen(false)}
                aria-label="Bildirişləri bağla"
              >
                <FaTimes />
              </button>
            </div>
          </header>

          <div className="notification-filters">
            <button
              type="button"
              className={!unreadOnly ? "active" : ""}
              onClick={() => setUnreadOnly(false)}
            >
              Hamısı
            </button>
            <button
              type="button"
              className={unreadOnly ? "active" : ""}
              onClick={() => setUnreadOnly(true)}
            >
              Oxunmamış
            </button>
          </div>

          {error && (
            <p className="notification-error" role="alert">
              {error}
            </p>
          )}

          <div className="notification-list">
            {isLoading ? (
              <p className="notification-empty">Yüklənir...</p>
            ) : notifications.length === 0 ? (
              <p className="notification-empty">
                {unreadOnly
                  ? "Oxunmamış bildiriş yoxdur."
                  : "Bildiriş yoxdur."}
              </p>
            ) : (
              notifications.map((notification) => (
                <article
                  key={notification.id}
                  className={`notification-item${notification.isRead ? "" : " unread"}`}
                >
                  <div className="notification-item-content">
                    <strong>{notification.title}</strong>
                    {renderMessage(notification)}
                    <time dateTime={notification.createdAt}>
                      {formatCreatedAt(notification.createdAt)}
                    </time>
                  </div>
                  <div className="notification-item-actions">
                    <button
                      type="button"
                      onClick={() => toggleReadState(notification)}
                      disabled={busyIds.has(notification.id)}
                      title={
                        notification.isRead
                          ? "Oxunmamış et"
                          : "Oxunmuş et"
                      }
                      aria-label={
                        notification.isRead
                          ? "Oxunmamış et"
                          : "Oxunmuş et"
                      }
                    >
                      {notification.isRead ? <FaEyeSlash /> : <FaCheck />}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNotification(notification)}
                      disabled={busyIds.has(notification.id)}
                      title="Sil"
                      aria-label="Bildirişi sil"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export default NotificationCenter;
