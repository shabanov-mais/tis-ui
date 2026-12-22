// Köhnə bildirişlər verilənlər bazasında xam ingilis statusu ilə saxlanılır
// ("task 2: Completed" / "task 2: InProgress"). Backend yeni bildirişləri
// artıq Azərbaycan dilində yaradır, amma bazadakı köhnə sətirlər göstərilərkən
// burada tərcümə olunur ki, ingilis statusları heç yerdə qalmasın.

export const RAW_TASK_STATUS_LABELS: Record<string, string> = {
  Pending: "Baxılmayıb",
  InProgress: "İcradadır",
  "In Progress": "İcradadır",
  Completed: "Tamamlanıb",
  Rejected: "Rədd edilib",
  AwaitingApproval: "Təsdiq gözləyir",
  Approved: "Təsdiqlənib",
  Returned: "Geri qaytarılıb",
  NotSubmitted: "Təqdim edilməyib",
};

const RAW_STATUS_PATTERN =
  /\b(Pending|In Progress|InProgress|Completed|Rejected|AwaitingApproval|NotSubmitted|Approved|Returned)\b/g;

/** Mətndəki bütün xam status sözlərini Azərbaycan ekvivalenti ilə əvəz edir. */
export function localizeRawTaskStatuses(text: string): string {
  return text.replace(
    RAW_STATUS_PATTERN,
    (raw) => RAW_TASK_STATUS_LABELS[raw] ?? raw,
  );
}

/**
 * Köhnə formatı — "{tapşırıq başlığı}: {xam status}" — çevirir:
 * "task 2: Completed" → "task 2: Tamamlanıb". Uyğun gəlməyən mətn dəyişməz qalır.
 */
/** Köhnə sistem mesajlarının sonundakı "[task:<guid>]" sətirini göstərmir. */
export function stripTaskMarkerSuffix(text: string): string {
  return text.replace(/\n\[task:[0-9a-fA-F-]+\]\s*$/, "");
}

export function rewriteLegacyTaskStatusMessage(message: string): string {
  const legacy = message.match(
    /^(.+?):\s*(Pending|In Progress|InProgress|Completed|Rejected)\s*$/,
  );
  if (!legacy) return message;
  return `${legacy[1]}: ${RAW_TASK_STATUS_LABELS[legacy[2]]}`;
}

export interface ShortTaskNotification {
  taskTitle: string;
  shortStatus: string;
}

/**
 * Status və təsdiq-gözləmə bildirişlərini qısa lakonik formata salır:
 * uzun cümə əvəzinə "{tapşırıq başlığı}: {qısa status}" çıxarılır ki,
 * link statusa yox, başlığın özünə qoyulsun.
 * - task_status, yeni format: "{aktyor} statusu {status} etdi : {başlıq}"
 * - task_status, köhnə format: "{başlıq}: {xam status}"
 * - *_approval_requested: "İcraçı ... təsdiqə göndərdi : {başlıq}"
 */
export function parseShortTaskNotification(
  type: string | undefined,
  message: string,
): ShortTaskNotification | null {
  if (!message) return null;

  if (type === "task_status") {
    const current = message.match(
      /^.*?\bstatusu\s+(.+?)\s+etdi\s*:\s*(.+?)\s*$/,
    );
    if (current) {
      return {
        taskTitle: current[2].trim(),
        shortStatus: localizeRawTaskStatuses(current[1].trim()),
      };
    }

    const legacy = message.match(
      /^(.+?):\s*(Pending|In Progress|InProgress|Completed|Rejected)\s*$/,
    );
    if (legacy) {
      return {
        taskTitle: legacy[1].trim(),
        shortStatus: RAW_TASK_STATUS_LABELS[legacy[2]],
      };
    }
    return null;
  }

  if (
    type === "task_completion_approval_requested" ||
    type === "subtask_approval_requested"
  ) {
    const approval = message.match(/təsdiqə göndərdi\s*:\s*(.+?)\s*$/);
    return approval
      ? { taskTitle: approval[1].trim(), shortStatus: "Təsdiq gözləyir" }
      : null;
  }

  return null;
}
