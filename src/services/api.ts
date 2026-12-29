const apiHost =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "localhost"
    : window.location.hostname;

export const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${apiHost}:5128/api`;

const isGuid = (value: string) =>
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export const parseApiDate = (value: string | Date): Date => {
  if (value instanceof Date) return value;

  const timestamp = value.trim();
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp);
  const isDateTime = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(timestamp);
  const normalized = isDateTime && !hasTimezone
    ? `${timestamp.replace(" ", "T")}Z`
    : timestamp;

  return new Date(normalized);
};

export const formatApiDateTime = (value: string | Date): string => {
  const date = parseApiDate(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("az-AZ");
};

const requireTaskGuid = (taskId: string) => {
  if (!isGuid(taskId)) {
    throw new Error("TapЕџД±rД±q serverdЙ™ saxlanmayД±b. SЙ™hifЙ™ni yenilЙ™yib yenidЙ™n cЙ™hd edin.");
  }
};

// TOKEN
export const getToken = (): string | null => localStorage.getItem("token");
export const setToken = (token: string) => localStorage.setItem("token", token);
export const getRefreshToken = (): string | null => localStorage.getItem("refreshToken");
export const setRefreshToken = (token: string) => localStorage.setItem("refreshToken", token);
export const removeToken = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
};

export type UserRole =
  | "SuperAdmin"
  | "Admin"
  | "DepartmentAdmin"
  | "Deputy"
  | "Employee";

const LEGACY_ROLE_MAP: Record<string, UserRole> = {
  "İşçi": "Employee",
  "Müavin": "Deputy",
  BolmeAdmin: "DepartmentAdmin",
  Employee: "Employee",
  Deputy: "Deputy",
  DepartmentAdmin: "DepartmentAdmin",
  Admin: "Admin",
  SuperAdmin: "SuperAdmin",
};

export const normalizeUserRole = (role?: string): UserRole => {
  if (!role) return "Employee";
  return LEGACY_ROLE_MAP[role] || "Employee";
};

// USER MAPPER — backend DTO → frontend User
export const mapUserDto = (dto: any) => ({
  id: (dto.id || dto.Id)?.toString() || undefined,
  login: dto.username || dto.Username || dto.login || "",
  password: "",
  role: normalizeUserRole(dto.role || dto.Role || dto.rol),
  fullName: dto.fullName || dto.FullName || dto.adSoyad || "",
  companyId:
    (dto.institutionId || dto.InstitutionId || dto.companyId)?.toString() ||
    undefined,
  departmentId:
    (dto.departmentId || dto.DepartmentId || dto.bolmeId)?.toString() ||
    undefined,
  fatherName: dto.fatherName || dto.FatherName || dto.ataAdi || undefined,
  rank: dto.rank || dto.Rank || dto.rutbe || undefined,
  isMilitaryRank:
    dto.isMilitaryRank ?? dto.IsMilitaryRank ?? dto.rutbeHerbidir ?? undefined,
  rankHierarchyOrder:
    dto.rankHierarchyOrder ??
    dto.RankHierarchyOrder ??
    dto.rutbeIyerarxiyaSirasi ??
    undefined,
  position: dto.position || dto.Position || dto.vezife || undefined,
});

export const getRoleDisplayName = (role?: string) => {
  if (!role) return "";
  const mapped = LEGACY_ROLE_MAP[role];
  if (mapped === "DepartmentAdmin") return "B\u00f6lm\u0259 r\u0259hb\u0259ri";
  if (mapped === "Admin") return "M\u00fc\u0259ssis\u0259 r\u0259hb\u0259ri";
  if (mapped === "Deputy") return "M\u00fcavin";
  if (mapped === "Employee") return "\u0130\u015f\u00e7i";
  return mapped || role;
};

type DelegationUser = {
  id?: string;
  role?: string;
  companyId?: string;
  departmentId?: string;
  rank?: string;
  isMilitaryRank?: boolean;
  rankHierarchyOrder?: number | null;
  fullName?: string;
};

const administrativeRank: Record<string, number> = {
  SuperAdmin: 3,
  Admin: 2,
  DepartmentAdmin: 1,
};

// Filters the picker; the API remains authoritative for delegation permission.
export const canDelegateTaskTo = (
  assigner: DelegationUser,
  target: DelegationUser,
) => {
  if (assigner.id && assigner.id === target.id) return true;
  const assignerRole = assigner.role ? normalizeUserRole(assigner.role) : "";
  const targetRole = target.role ? normalizeUserRole(target.role) : "";
  if (assignerRole === "SuperAdmin") return true;

  const assignerRoleRank = administrativeRank[assignerRole] || 0;
  const targetRoleRank = administrativeRank[targetRole] || 0;
  if (assignerRoleRank > targetRoleRank) {
    if (assignerRole === "Admin") {
      return Boolean(
        assigner.companyId &&
          assigner.companyId === target.companyId,
      );
    }

    if (assignerRole === "DepartmentAdmin") {
      return Boolean(
        assigner.companyId &&
          assigner.companyId === target.companyId &&
          assigner.departmentId &&
          assigner.departmentId === target.departmentId,
      );
    }
  }

  // Military superiority within the same department (mirrors backend):
  // an Employee with a higher military rank can delegate to a lower-ranked
  // Employee in the same department; civilian/no rank counts as lowest.
  if (
    assignerRole === "Employee" &&
    targetRole === "Employee" &&
    assigner.companyId &&
    assigner.companyId === target.companyId &&
    assigner.departmentId &&
    assigner.departmentId === target.departmentId
  ) {
    if (!assigner.isMilitaryRank || assigner.rankHierarchyOrder == null) {
      return false;
    }
    const targetOrder = target.isMilitaryRank
      ? target.rankHierarchyOrder
      : undefined;
    return targetOrder == null || assigner.rankHierarchyOrder > targetOrder;
  }

  return false;
};

// Yönləndirmə siyahısı rütbə üzrə yuxarıdan aşağıya: HierarchyOrder azalan
// (Ordu generalı 18 → ... → Mayor 12 → ... → Əsgər 0). Rütbəsiz ən altda.
export const compareUsersByRank = (
  a: { rankHierarchyOrder?: number | null; fullName?: string },
  b: { rankHierarchyOrder?: number | null; fullName?: string },
): number => {
  const ao = a.rankHierarchyOrder ?? -1;
  const bo = b.rankHierarchyOrder ?? -1;
  if (ao !== bo) return bo - ao;
  return (a.fullName ?? "").localeCompare(b.fullName ?? "", "az-AZ");
};

export const sortUsersByRank = <T extends DelegationUser>(users: T[]): T[] =>
  [...users].sort(compareUsersByRank);

// TASK STATUS MAPPER
const mapTaskItemStatus = (
  s: string,
): "gozlenir" | "icrada" | "tamamlandi" | undefined => {
  if (s === "Pending") return "gozlenir";
  if (s === "InProgress") return "icrada";
  if (s === "Completed") return "tamamlandi";
  return undefined;
};

const mapTaskAssigneeDto = (a: any) => ({
  id: (a.UserId || a.userId)?.toString(),
  login: a.Login || a.login || "",
  fullName: a.FullName || a.fullName || "",
  position: a.Position || a.position || undefined,
  rank: a.Rank || a.rank || undefined,
  rankHierarchyOrder:
    a.RankHierarchyOrder ?? a.rankHierarchyOrder ?? undefined,
  isCompleted: (a.Status || a.status) === "Completed",
  status: mapTaskItemStatus(a.Status || a.status),
  isObserver: a.isObserver ?? a.IsObserver ?? false,
  isInformational: a.isInformational ?? a.IsInformational ?? false,
  isInfoAcknowledged: a.isInfoAcknowledged ?? a.IsInfoAcknowledged ?? false,
  infoAcknowledgedAt: a.infoAcknowledgedAt ?? a.InfoAcknowledgedAt ?? undefined,
});

// TASK RECURRENCE — backend enum: sorğuda rəqəm, cavabda ad ("Weekly" və s.)
export const RECURRENCE_NAMES = ["None", "Daily", "Weekly", "Monthly", "Yearly"] as const;
export type TaskRecurrenceName = (typeof RECURRENCE_NAMES)[number];

export const normalizeRecurrence = (value: any): TaskRecurrenceName => {
  if (typeof value === "number") return RECURRENCE_NAMES[value] || "None";
  return (RECURRENCE_NAMES as readonly string[]).includes(value) ? value : "None";
};

export const recurrenceToNumeric = (value: any): number => {
  if (typeof value === "number") return value;
  const index = (RECURRENCE_NAMES as readonly string[]).indexOf(value);
  return index >= 0 ? index : 0;
};

export const recurrenceLabelAz = (value?: string | null): string => {
  switch (value) {
    case "Daily": return "Hər gün";
    case "Weekly": return "Hər həftə";
    case "Monthly": return "Hər ay";
    case "Yearly": return "Hər il";
    default: return "";
  }
};

// TASK MAPPER — backend TaskResponseDto → frontend NewTask
export const mapTaskDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  title: dto.Title || dto.title || "",
  note: dto.Note || dto.note || dto.Description || dto.description || "",
  creatorName: dto.CreatorName || dto.creatorName || "",
  creatorLogin: dto.CreatorLogin || dto.creatorLogin || "",
  assignees: (dto.Assignees || dto.assignees || []).map(
    mapTaskAssigneeDto,
  ),
  currentAssignees: (
    dto.CurrentAssignees ||
    dto.currentAssignees ||
    []
  ).map(mapTaskAssigneeDto),
  routingHistory: (
    dto.RoutingHistory ||
    dto.routingHistory ||
    []
  ).map((step: any) => ({
    fromUserId: (step.FromUserId || step.fromUserId || "").toString(),
    fromName: step.FromName || step.fromName || undefined,
    fromLogin: step.FromLogin || step.fromLogin || undefined,
    fromPosition: step.FromPosition || step.fromPosition || undefined,
    fromRank: step.FromRank || step.fromRank || undefined,
    fromRole: step.FromRole || step.fromRole || undefined,
    assignedAt: step.AssignedAt || step.assignedAt || "",
    recipients: (step.Recipients || step.recipients || []).map(
      (recipient: any) => ({
        userId: (
          recipient.UserId ||
          recipient.userId ||
          ""
        ).toString(),
        fullName: recipient.FullName || recipient.fullName || "",
        login: recipient.Login || recipient.login || "",
        position: recipient.Position || recipient.position || undefined,
        rank: recipient.Rank || recipient.rank || undefined,
        rankHierarchyOrder:
          recipient.RankHierarchyOrder ??
          recipient.rankHierarchyOrder ??
          undefined,
        isInformationOnly:
          recipient.IsInformationOnly ??
          recipient.isInformationOnly ??
          false,
      }),
    ),
  })),
  deadline:
    dto.Deadline || dto.deadline
      ? new Date(dto.Deadline || dto.deadline).toISOString().split("T")[0]
      : "",
  recurrence: normalizeRecurrence(dto.Recurrence ?? dto.recurrence),
  files: (dto.Files || dto.files || []).map((f: any) => ({
    name: f.FileName || f.fileName || "",
    size: Number(f.FileSize || f.fileSize || 0),
    type: f.ContentType || f.contentType || "",
    base64: f.Base64Data || f.base64Data || "",
  })),
  createdAt:
    dto.CreatedAt || dto.createdAt
      ? formatApiDateTime(dto.CreatedAt || dto.createdAt)
      : new Date().toLocaleString("az-AZ"),
  isCompleted: dto.IsCompleted || dto.isCompleted || false,
  completedAt:
    dto.CompletedAt || dto.completedAt
      ? formatApiDateTime(dto.CompletedAt || dto.completedAt)
      : undefined,
  completionApprovalStatus: dto.CompletionApprovalStatus || dto.completionApprovalStatus || "NotSubmitted",
  completionSubmittedById: (dto.CompletionSubmittedById || dto.completionSubmittedById)?.toString() || undefined,
  completionSubmittedAt: dto.CompletionSubmittedAt || dto.completionSubmittedAt || undefined,
  completionReviewerId: (dto.CompletionReviewerId || dto.completionReviewerId)?.toString() || undefined,
  completionReviewedById: (dto.CompletionReviewedById || dto.completionReviewedById)?.toString() || undefined,
  completionReviewedAt: dto.CompletionReviewedAt || dto.completionReviewedAt || undefined,
  comments: (dto.Comments || dto.comments || []).map((c: any) => ({
    id: (c.Id || c.id || "").toString(),
    authorLogin: c.AuthorLogin || c.authorLogin || "",
    authorName: c.AuthorName || c.authorName || "",
    text: c.Text || c.text || "",
    file: c.FileName || c.fileName
      ? {
          name: c.FileName || c.fileName,
          size: Number(c.FileSize || c.fileSize || 0),
          type: c.ContentType || c.contentType || "",
          base64: c.Base64Data || c.base64Data || "",
        }
      : undefined,
    replyToCommentId: c.ReplyToCommentId || c.replyToCommentId || undefined,
    replyToAuthorName: c.ReplyToAuthorName || c.replyToAuthorName || undefined,
    replyToText: c.ReplyToText || c.replyToText || undefined,
    readBy: c.ReadBy || c.readBy || [],
    isDeleted: c.IsDeleted ?? c.isDeleted ?? false,
    createdAt:
      c.CreatedAt || c.createdAt
        ? formatApiDateTime(c.CreatedAt || c.createdAt)
        : "",
  })),
  isUrgent: (dto.Priority || dto.priority) === "Critical",
  unreadByLogins: dto.unreadByLogins || dto.UnreadByLogins || [],
  subTasks: (dto.SubTasks || dto.subTasks || []).map((s: any) => ({
    id: (s.Id || s.id || "").toString(),
    title: s.Title || s.title || "",
    isCompleted: s.IsCompleted ?? s.isCompleted ?? false,
    approvalStatus: s.ApprovalStatus || s.approvalStatus || "NotSubmitted",
    reviewerId: (s.ReviewerId || s.reviewerId)?.toString() || undefined,
    submittedById:
      (s.SubmittedById || s.submittedById)?.toString() || undefined,
    submittedAt: s.SubmittedAt || s.submittedAt || undefined,
    reviewedById:
      (s.ReviewedById || s.reviewedById)?.toString() || undefined,
    reviewedAt: s.ReviewedAt || s.reviewedAt || undefined,
    assigneeId: (s.AssigneeId || s.assigneeId || "").toString() || undefined,
    assigneeName: s.AssigneeName || s.assigneeName || undefined,
    assigneeLogin: s.AssigneeLogin || s.assigneeLogin || undefined,
    assignees: (s.Assignees || s.assignees || []).map((a: any) => ({
      id: (a.UserId || a.userId || "").toString(),
      name: a.FullName || a.fullName || "",
      login: a.Login || a.login || "",
    })),
    completedById: (s.CompletedById || s.completedById || "").toString() || undefined,
    completedByName: s.CompletedByName || s.completedByName || undefined,
    completedByLogin: s.CompletedByLogin || s.completedByLogin || undefined,
    unreadByLogins: s.UnreadByLogins || s.unreadByLogins || [],
  })),
});

// ANNOUNCEMENT MAPPER — backend AnnouncementDto → frontend Announcement
export const mapAnnouncementDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  title: dto.Title || dto.title || "",
  text: dto.Text || dto.text || "",
  createdAt:
    dto.CreatedAt || dto.createdAt
      ? formatApiDateTime(dto.CreatedAt || dto.createdAt)
      : "",
  readByLogins: dto.ReadByLogins || dto.readByLogins || [],
  recipients:
    dto.IsForAll || dto.isForAll
      ? ("hamisi" as const)
      : dto.Recipients || dto.recipients || [],
  senderLogin: dto.CreatorLogin || dto.creatorLogin || "",
  senderName: dto.CreatorLogin || dto.creatorLogin || "",
  senderRole: "",
  companyId: undefined as string | undefined,
  departmentId: undefined as string | undefined,
});

export const mapNotificationDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  type: dto.Type || dto.type || "",
  title: dto.Title || dto.title || "",
  message: dto.Message || dto.message || "",
  createdAt: dto.CreatedAt || dto.createdAt || "",
  isRead: dto.IsRead ?? dto.isRead ?? false,
  readAt: dto.ReadAt || dto.readAt || undefined,
  relatedEntityType:
    dto.RelatedEntityType || dto.relatedEntityType || undefined,
  relatedEntityId:
    (dto.RelatedEntityId || dto.relatedEntityId)?.toString() || undefined,
});

// HTTP CLIENT
const userFriendlyApiError = (payload: any): string => {
  const rawErrors = Array.isArray(payload) ? payload : payload?.errors;
  const messages: string[] = Array.isArray(rawErrors)
    ? rawErrors.filter((value: unknown): value is string => typeof value === "string")
    : rawErrors && typeof rawErrors === "object"
      ? Object.values(rawErrors).flat().filter((value): value is string => typeof value === "string")
      : [];
  const rawMessage = messages[0] || payload?.message || payload?.title;
  if (typeof rawMessage !== "string" || !rawMessage.trim()) return "X\u0259ta baş verdi. Yenidən cəhd edin.";
  const normalized = rawMessage.toLowerCase();
  if (normalized.includes("passwords must have at least one uppercase")) return "Parolda \u0259n az\u0131 bir b\u00f6y\u00fck h\u0259rf olmal\u0131d\u0131r (A–Z).";
  if (normalized.includes("passwords must have at least one digit")) return "Parolda \u0259n az\u0131 bir r\u0259q\u0259m olmal\u0131d\u0131r (0-9).";
  if (normalized.includes("passwords must have at least one lowercase")) return "Parolda \u0259n az\u0131 bir ki\u00e7ik h\u0259rf olmal\u0131d\u0131r (a–z).";
  if (normalized.includes("passwords must have at least one non alphanumeric")) return "Parolda \u0259n az\u0131 bir x\u00fcsusi simvol olmal\u0131d\u0131r (m\u0259s\u0259l\u0259n, ! v\u0259 ya #).";
  if (normalized.includes("passwords must be at least") && normalized.includes("characters")) return "Parol \u00e7ox q\u0131sad\u0131r. Daha uzun parol daxil edin.";
  if (normalized.includes("minimum length") && normalized.includes("password")) {
    const minimumLength = normalized.match(/minimum length of ['\"]?(\d+)/)?.[1];
    if (minimumLength) return `Parol \u0259n az\u0131 ${minimumLength} simvoldan ibar\u0259t olmal\u0131d\u0131r.`;
    return "Parol \u00e7ox q\u0131sad\u0131r. Daha uzun parol daxil edin.";
  }
  if (normalized.includes("password mismatch")) return "Cari parol d\u00fczg\u00fcn deyil.";
  if (normalized.includes("already taken")) return "Bu m\u0259lumat art\u0131q istifad\u0259 olunur. Ba\u015fqa d\u0259y\u0259r daxil edin.";
  if (normalized.includes("invalid email")) return "E-po\u00e7t \u00fcnvan\u0131 d\u00fczg\u00fcn deyil.";
  if (normalized.includes("invalid username")) return "Login format\u0131 d\u00fczg\u00fcn deyil.";
  if (normalized.includes("one or more validation errors occurred")) return "Daxil etdiyiniz m\u0259lumatlar\u0131 yoxlay\u0131n.";
  if (/\b(the|must|invalid|required|failed|error|exception|request|user|password)\b/i.test(rawMessage)) return "Sor\u011fu icra olunmad\u0131. Daxil etdiyiniz m\u0259lumatlar\u0131 yoxlay\u0131b yenid\u0259n c\u0259hd edin.";
  return rawMessage;
};
// Access token müddəti bitəndə refresh token ilə sessiyanı sessiyasız
// (login ekranına atmadan) yeniləyirik. Paralel 401-lər üçün tək promise —
// hamısı eyni refresh əməliyyatını gözləyib yeni token-lə təkrarlanir.
let refreshTokenPromise: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;
  if (!refreshTokenPromise) {
    refreshTokenPromise = (async () => {
      try {
        const response = await fetch(`${API_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        if (!response.ok) return null;
        const data = await response.json();
        if (!data?.token) return null;
        setToken(data.token);
        if (data.refreshToken) setRefreshToken(data.refreshToken);
        return data.token as string;
      } catch {
        return null;
      } finally {
        refreshTokenPromise = null;
      }
    })();
  }
  return refreshTokenPromise;
};

const request = async (
  endpoint: string,
  options: RequestInit = {},
  retryOn401 = true,
) => {
  const token = getToken();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });
  if (
    response.status === 401 &&
    retryOn401 &&
    endpoint !== "/auth/refresh" &&
    endpoint !== "/auth/login"
  ) {
    const newToken = await refreshAccessToken();
    if (newToken) return request(endpoint, options, false);
  }
  if (!response.ok) {
    if (response.status === 401) removeToken();
    const error = await response.json().catch(() => ({}));
    throw new Error(userFriendlyApiError(error));
  }
  if (response.status === 204) return null;
  return response.json();
};

// AUTH
export const authAPI = {
  login: async (login: string, password: string) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: login, password }),
    }),
  register: async (dto: any) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(dto) }),
  logout: async () => {
    const refreshToken = getRefreshToken();
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: refreshToken ?? "" }),
      });
    } catch {
      // Şəbəkə xətası olsa belə lokal sessiya bağlanır
    }
    removeToken();
  },
  me: async () => request("/auth/me"),
  changeCredentials: async (currentPassword: string, newUsername?: string, newPassword?: string) =>
    request("/auth/change-credentials", {
      method: "PUT",
      body: JSON.stringify({ currentPassword, newUsername, newPassword }),
    }),
};

// Д°STД°FADЖЏГ‡Д°LЖЏR
export const usersAPI = {
  getAll: async (filters?: { institutionId?: string; departmentId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.institutionId) params.set("institutionId", filters.institutionId);
    if (filters?.departmentId) params.set("departmentId", filters.departmentId);
    const query = params.toString();
    return request(query ? `/users?${query}` : "/users");
  },
  create: async (user: any) =>
    request("/users", { method: "POST", body: JSON.stringify(user) }),
  update: async (id: string, data: any) =>
    request(`/users/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: async (id: string) => request(`/users/${id}`, { method: "DELETE" }),
};

export const favoritesAPI = {
  getMine: async (): Promise<string[]> => request("/favorites"),
  add: async (userId: string) => request(`/favorites/${userId}`, { method: "POST" }),
  remove: async (userId: string) => request(`/favorites/${userId}`, { method: "DELETE" }),
};

export const taskFavoritesAPI = {
  getMine: async (): Promise<string[]> => request("/task-favorites"),
  add: async (taskId: string) => request(`/task-favorites/${taskId}`, { method: "POST" }),
  remove: async (taskId: string) => request(`/task-favorites/${taskId}`, { method: "DELETE" }),
};

export interface UserRankOption {
  id: number;
  name: string;
  isMilitary: boolean;
  hierarchyOrder: number | null;
}

export const ranksAPI = {
  getAll: async (): Promise<UserRankOption[]> => request("/ranks"),
};

// TAPЕћIRIQLAR
export const tasksAPI = {
  getAll: async () => {
    const data = await request("/tasks/scope");
    return (data || []).map(mapTaskDto);
  },
  getById: async (id: string) => mapTaskDto(await request(`/tasks/${id}`)),
  create: async (task: any) => {
    const dto = {
      Title: task.title,
      Note: task.note || "",
      Priority: task.isUrgent ? 3 : 1,
      AssigneeIds: (task.assignees || [])
        .map((s: any) => s.id)
        .filter(Boolean),
      Deadline: task.deadline
        ? new Date(task.deadline + "T00:00:00").toISOString()
        : null,
      Recurrence: recurrenceToNumeric(task.recurrence),
      Files: (task.files || []).map((f: any) => ({
        FileName: f.name,
        FileSize: f.size,
        ContentType: f.type,
        Base64Data: f.base64,
      })),
    };
    const result = await request("/tasks", {
      method: "POST",
      body: JSON.stringify(dto),
    });
    const createdTask = mapTaskDto(result);
    if (!isGuid(createdTask.id)) {
      throw new Error("Server tapЕџД±rД±q ГјГ§Гјn dГјzgГјn ID qaytarmadД±.");
    }
    return createdTask;
  },
  update: async (id: string, data: any) => {
    const dto: any = {
      Title: data.title || data.Title || "",
      Note: data.note ?? data.Note ?? "",
      Priority: data.isUrgent ? 3 : 1,
      Assignees: (data.assignees || [])
        .filter((s: any) => s.id)
        .map((s: any) => ({
          id: s.id,
          isObserver: Boolean(s.isObserver),
          isInformational: Boolean(s.isInformational),
        })),
      Deadline: data.deadline
        ? new Date(data.deadline + "T00:00:00").toISOString()
        : null,
      Recurrence: recurrenceToNumeric(data.recurrence),
      Files: (data.files || []).map((f: any) => ({
        FileName: f.name,
        FileSize: f.size,
        ContentType: f.type,
        Base64Data: f.base64,
      })),
    };
    const result = await request(`/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify(dto),
    });
    return result ? mapTaskDto(result) : null;
  },
  delegate: async (id: string, assigneeIds: string[], observerIds: string[] = []) => {
    requireTaskGuid(id);
    const result = await request(`/tasks/${id}/delegate`, {
      method: "POST",
      body: JSON.stringify({ AssigneeIds: assigneeIds, ObserverIds: observerIds }),
    });
    return mapTaskDto(result);
  },
  withdrawDelegation: async (id: string, userId?: string) => {
    requireTaskGuid(id);
    const result = await request(`/tasks/${id}/delegate/withdraw`, {
      method: "POST",
      body: JSON.stringify({ UserId: userId ?? null }),
    });
    return mapTaskDto(result);
  },
  toggleObserver: async (id: string, userId: string) => {
    requireTaskGuid(id);
    const result = await request(`/tasks/${id}/assignees/${userId}/toggle-observer`, {
      method: "POST",
    });
    return mapTaskDto(result);
  },
  delete: async (id: string) => request(`/tasks/${id}`, { method: "DELETE" }),
  complete: async (id: string, value = true) =>
    request(`/tasks/${id}/complete`, {
      method: "PATCH",
      body: JSON.stringify(value),
    }),
  submitCompletion: async (id: string) => {
    requireTaskGuid(id);
    return mapTaskDto(await request(`/tasks/${id}/submit-completion`, { method: "POST" }));
  },
  withdrawCompletion: async (id: string) => {
    requireTaskGuid(id);
    return mapTaskDto(await request(`/tasks/${id}/withdraw-completion`, { method: "POST" }));
  },
  reviewCompletion: async (id: string, approve: boolean) => {
    requireTaskGuid(id);
    return mapTaskDto(await request(`/tasks/${id}/completion-review`, {
      method: "PATCH", body: JSON.stringify({ Approve: approve }),
    }));
  },
  updateStatus: async (id: string, status: string | number) =>
    request(`/tasks/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(status),
    }),
  acknowledgeInfo: async (id: string) => {
    requireTaskGuid(id);
    return request(`/tasks/${id}/acknowledge-info`, { method: "PATCH" });
  },
  addComment: async (
    id: string,
    text: string,
    file?: { fileName: string; fileSize: number; contentType: string; base64Data: string },
    replyToCommentId?: string,
  ) =>
    request(`/tasks/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ Text: text, ReplyToCommentId: replyToCommentId ?? null, ...file }),
    }),
  deleteComment: async (taskId: string, commentId: string) =>
    request(`/tasks/${taskId}/comments/${commentId}`, { method: "DELETE" }),
  editComment: async (taskId: string, commentId: string, text: string) =>
    request(`/tasks/${taskId}/comments/${commentId}`, {
      method: "PATCH",
      body: JSON.stringify({ Text: text }),
    }),
  markAsRead: async (taskId: string) =>
    request(`/tasks/${taskId}/read`, { method: "POST" }),
  markSubTaskAsRead: async (taskId: string, subTaskId: string) =>
    request(`/tasks/${taskId}/subtasks/${subTaskId}/read`, { method: "POST" }),
  addSubTask: async (taskId: string, title: string) => {
    requireTaskGuid(taskId);
    return request(`/tasks/${taskId}/subtasks`, {
      method: "POST",
      body: JSON.stringify(title),
    });
  },
  updateSubTask: async (taskId: string, subTaskId: string, title: string) => {
    requireTaskGuid(taskId);
    return request(`/tasks/${taskId}/subtasks/${subTaskId}`, {
      method: "PATCH",
      body: JSON.stringify(title),
    });
  },
  assignSubTask: async (taskId: string, subTaskId: string, assigneeIds: string[]) => {
    requireTaskGuid(taskId);
    return request(`/tasks/${taskId}/subtasks/${subTaskId}/assign`, {
      method: "PATCH",
      body: JSON.stringify({ AssigneeIds: assigneeIds }),
    });
  },
  toggleSubTask: async (taskId: string, subTaskId: string) => {
    requireTaskGuid(taskId);
    return request(`/tasks/${taskId}/subtasks/${subTaskId}/toggle`, {
      method: "PATCH",
    });
  },
  submitSubTask: async (taskId: string, subTaskId: string) => {
    requireTaskGuid(taskId);
    return request(`/tasks/${taskId}/subtasks/${subTaskId}/submit`, {
      method: "POST",
    });
  },
  withdrawSubTaskSubmission: async (taskId: string, subTaskId: string) => {
    requireTaskGuid(taskId);
    return request(`/tasks/${taskId}/subtasks/${subTaskId}/withdraw`, {
      method: "PATCH",
    });
  },
  reviewSubTask: async (
    taskId: string,
    subTaskId: string,
    approve: boolean,
  ) => {
    requireTaskGuid(taskId);
    return request(`/tasks/${taskId}/subtasks/${subTaskId}/review`, {
      method: "PATCH",
      body: JSON.stringify({ Approve: approve }),
    });
  },
  deleteSubTask: async (taskId: string, subTaskId: string) => {
    requireTaskGuid(taskId);
    return request(`/tasks/${taskId}/subtasks/${subTaskId}`, { method: "DELETE" });
  },
};

// ANNOUNCEMENTS
export const announcementsAPI = {
  getAll: async () => {
    const data = await request("/announcements");
    return (data || []).map(mapAnnouncementDto);
  },
  getAllSent: async () => {
    const data = await request("/announcements/all");
    return (data || []).map(mapAnnouncementDto);
  },
  create: async (announcement: any) => {
    const dto = {
      Title: announcement.title,
      Text: announcement.text,
      IsForAll: announcement.recipients === "hamisi",
      RecipientLogins: announcement.recipients !== "hamisi" ? announcement.recipients : [],
    };
    const result = await request("/announcements", {
      method: "POST",
      body: JSON.stringify(dto),
    });
    return mapAnnouncementDto(result);
  },
  markAsRead: async (id: string, _login: string) =>
    request(`/announcements/${id}/read`, { method: "POST" }),
  delete: async (id: string) =>
    request(`/announcements/${id}`, { method: "DELETE" }),
};

export const notificationsAPI = {
  getAll: async (unreadOnly = false) => {
    const data = await request(
      `/notifications?unreadOnly=${unreadOnly}`,
    );
    return (data || []).map(mapNotificationDto);
  },
  getUnreadCount: async () => {
    const data = await request("/notifications/unread-count");
    return Number(data?.count ?? data?.Count ?? 0);
  },
  markRead: async (id: string) =>
    mapNotificationDto(
      await request(`/notifications/${id}/read`, { method: "PATCH" }),
    ),
  markUnread: async (id: string) =>
    mapNotificationDto(
      await request(`/notifications/${id}/unread`, { method: "PATCH" }),
    ),
  delete: async (id: string) =>
    request(`/notifications/${id}`, { method: "DELETE" }),
  clearAll: async () =>
    request("/notifications/clear-all", { method: "DELETE" }),
};

// INSTITUTIONS & DEPARTMENTS
export const mapInstitutionDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  name: dto.name || dto.Name || "",
  adminLogin: dto.AdminUsername || dto.adminUsername || "",
  createdAt:
    dto.createdAt || dto.CreatedAt
      ? new Date(dto.createdAt || dto.CreatedAt).toLocaleDateString("az-AZ")
      : "",
  userCount: dto.UserCount ?? dto.userCount ?? 0,
  departmentCount: dto.departmentCount ?? dto.DepartmentCount ?? 0,
  logo: dto.Logo || dto.logo || undefined,
});

export const mapDepartmentDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  name: dto.name || dto.Name || "",
  companyId: (dto.institutionId || dto.InstitutionId || "").toString(),
  institutionName: dto.institutionName || dto.InstitutionName || undefined,
  adminLogin: dto.AdminUsername || dto.adminUsername || undefined,
  userCount: dto.UserCount ?? dto.userCount ?? 0,
});

export const institutionsAPI = {
  getAll: async () => request("/institutions"),
  getById: async (id: string) => request(`/institutions/${id}`),
  create: async (dto: any) =>
    request("/institutions", { method: "POST", body: JSON.stringify(dto) }),
  update: async (id: string, dto: any) =>
    request(`/institutions/${id}`, { method: "PUT", body: JSON.stringify(dto) }),
  delete: async (id: string) =>
    request(`/institutions/${id}`, { method: "DELETE" }),
};

export const departmentsAPI = {
  getAll: async (institutionId?: string) =>
    request(
      institutionId
        ? `/departments?institutionId=${institutionId}`
        : "/departments",
    ),
  create: async (dto: any) =>
    request("/departments", { method: "POST", body: JSON.stringify(dto) }),
  update: async (id: string, dto: any) =>
    request(`/departments/${id}`, { method: "PUT", body: JSON.stringify(dto) }),
  delete: async (id: string) =>
    request(`/departments/${id}`, { method: "DELETE" }),
};

// ACTIVITY LOG
export const logsAPI = {
  getAll: async () => request("/activitylog"),
  create: async (log: any) =>
    request("/activitylog", { method: "POST", body: JSON.stringify(log) }),
};

// NOTES
const mapNoteDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  text: dto.text ?? dto.Text ?? "",
  details: dto.details ?? dto.Details ?? "",
  isCompleted: dto.isCompleted ?? dto.IsCompleted ?? false,
  createdAt: dto.createdAt ?? dto.CreatedAt ?? "",
  isDateEnabled: dto.isDateEnabled ?? dto.IsDateEnabled ?? false,
  isTimeEnabled: dto.isTimeEnabled ?? dto.IsTimeEnabled ?? false,
  date: dto.date ?? dto.Date ?? undefined,
  time: dto.time ?? dto.Time ?? undefined,
});

export const notesAPI = {
  getAll: async (_login: string) => {
    const data = await request("/notes");
    return (data || []).map(mapNoteDto);
  },
  create: async (_login: string, note: any) => {
    const dto = {
      text: note.text || "",
      details: note.details || "",
      isCompleted: note.isCompleted ?? false,
      isDateEnabled: note.isDateEnabled ?? false,
      isTimeEnabled: note.isTimeEnabled ?? false,
      date: note.date || null,
      time: note.time || null,
    };
    const result = await request("/notes", {
      method: "POST",
      body: JSON.stringify(dto),
    });
    return mapNoteDto(result);
  },
  update: async (_login: string, id: string, data: any) => {
    const dto = {
      text: data.text || "",
      details: data.details || "",
      isCompleted: data.isCompleted ?? false,
      isDateEnabled: data.isDateEnabled ?? false,
      isTimeEnabled: data.isTimeEnabled ?? false,
      date: data.date || null,
      time: data.time || null,
    };
    const result = await request(`/notes/${id}`, {
      method: "PUT",
      body: JSON.stringify(dto),
    });
    return result ? mapNoteDto(result) : null;
  },
  delete: async (_login: string, id: string) => {
    await request(`/notes/${id}`, { method: "DELETE" });
    return null;
  },
};
