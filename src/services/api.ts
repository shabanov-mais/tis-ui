const apiHost =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "localhost"
    : window.location.hostname;

const API_URL =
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
export const removeToken = () => localStorage.removeItem("token");

// USER MAPPER вЂ” backend PascalCase в†’ frontend camelCase
export const mapUserDto = (dto: any) => ({
  id: (dto.id || dto.Id)?.toString() || undefined,
  login: dto.username || dto.Username || dto.login || "",
  parol: "",
  rol: dto.role || dto.Role || dto.rol || "Д°ЕџГ§i",
  adSoyad: dto.fullName || dto.FullName || dto.adSoyad || "",
  companyId:
    (dto.muessiseId || dto.MuessiseId || dto.companyId)?.toString() ||
    undefined,
  bolmeId: (dto.bolmeId || dto.BolmeId)?.toString() || undefined,
  ataAdi: dto.ataAdi || dto.AtaAdi || undefined,
  rutbe: dto.rutbe || dto.Rutbe || undefined,
  rutbeHerbidir: dto.rutbeHerbidir ?? dto.RutbeHerbidir ?? undefined,
  rutbeIyerarxiyaSirasi:
    dto.rutbeIyerarxiyaSirasi ?? dto.RutbeIyerarxiyaSirasi ?? undefined,
  vezife: dto.vezife || dto.Vezife || undefined,
});

export const getRoleDisplayName = (role?: string) => {
  if (role === "BolmeAdmin") return "B\u00f6lm\u0259 r\u0259hb\u0259ri";
  if (role === "Admin") return "M\u00fc\u0259ssis\u0259 r\u0259hb\u0259ri";
  return role || "";
};

type DelegationUser = {
  id?: string;
  rol?: string;
  companyId?: string;
  bolmeId?: string;
  rutbe?: string;
  rutbeHerbidir?: boolean;
  rutbeIyerarxiyaSirasi?: number;
};

const administrativeRank: Record<string, number> = {
  SuperAdmin: 3,
  Admin: 2,
  BolmeAdmin: 1,
};

// Filters the picker; the API remains authoritative for delegation permission.
export const canDelegateTaskTo = (
  assigner: DelegationUser,
  target: DelegationUser,
) => {
  if (assigner.id && assigner.id === target.id) return true;
  if (assigner.rol === "SuperAdmin") return true;

  const assignerRoleRank = administrativeRank[assigner.rol || ""] || 0;
  const targetRoleRank = administrativeRank[target.rol || ""] || 0;
  if (assignerRoleRank > targetRoleRank) {
    if (assigner.rol === "Admin") {
      return Boolean(
        assigner.companyId &&
          assigner.companyId === target.companyId,
      );
    }

    if (assigner.rol === "BolmeAdmin") {
      return Boolean(
        assigner.companyId &&
          assigner.companyId === target.companyId &&
          assigner.bolmeId &&
          assigner.bolmeId === target.bolmeId,
      );
    }
  }

  return false;
};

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
  adSoyad: a.FullName || a.fullName || "",
  vezife: a.Position || a.position || undefined,
  rutbe: a.Rank || a.rank || undefined,
  icraEdilib: (a.Status || a.status) === "Completed",
  status: mapTaskItemStatus(a.Status || a.status),
  nezaretci: a.IsNezaretci || a.isNezaretci || false,
  melumat: a.IsMelumat || a.isMelumat || false,
});

// TASK MAPPER вЂ” backend TaskResponseDto в†’ frontend NewTask
export const mapTaskDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  tapsirigAdi: dto.Title || dto.title || "",
  qeyd: dto.Note || dto.note || dto.Description || dto.description || "",
  veren: dto.CreatorName || dto.creatorName || "",
  verenLogin: dto.CreatorLogin || dto.creatorLogin || "",
  secilmisShexsler: (dto.Assignees || dto.assignees || []).map(
    mapTaskAssigneeDto,
  ),
  hazirkiIcracilar: (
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
  fayllar: (dto.Files || dto.files || []).map((f: any) => ({
    name: f.FileName || f.fileName || "",
    size: Number(f.FileSize || f.fileSize || 0),
    type: f.ContentType || f.contentType || "",
    base64: f.Base64Data || f.base64Data || "",
  })),
  tarix:
    dto.CreatedAt || dto.createdAt
      ? formatApiDateTime(dto.CreatedAt || dto.createdAt)
      : new Date().toLocaleString("az-AZ"),
  tamamlanib: dto.IsCompleted || dto.isCompleted || false,
  tamamlanmaTarixi:
    dto.CompletedAt || dto.completedAt
      ? formatApiDateTime(dto.CompletedAt || dto.completedAt)
      : undefined,
  completionApprovalStatus: dto.CompletionApprovalStatus || dto.completionApprovalStatus || "NotSubmitted",
  completionSubmittedById: (dto.CompletionSubmittedById || dto.completionSubmittedById)?.toString() || undefined,
  completionSubmittedAt: dto.CompletionSubmittedAt || dto.completionSubmittedAt || undefined,
  completionReviewerId: (dto.CompletionReviewerId || dto.completionReviewerId)?.toString() || undefined,
  completionReviewedById: (dto.CompletionReviewedById || dto.completionReviewedById)?.toString() || undefined,
  completionReviewedAt: dto.CompletionReviewedAt || dto.completionReviewedAt || undefined,
  mesajlar: (dto.Comments || dto.comments || []).map((c: any) => ({
    id: (c.Id || c.id || "").toString(),
    yazanLogin: c.AuthorLogin || c.authorLogin || "",
    yazanAd: c.AuthorName || c.authorName || "",
    metn: c.Text || c.text || "",
    fayl: c.FileName || c.fileName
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
    oxuyanlar: c.ReadBy || c.readBy || [],
    silinib: c.IsDeleted ?? c.isDeleted ?? false,
    tarix:
      c.CreatedAt || c.createdAt
        ? formatApiDateTime(c.CreatedAt || c.createdAt)
        : "",
  })),
  tecili: (dto.Priority || dto.priority) === "Critical",
  oxumamislar: dto.Oxumamislar || dto.oxumamislar || [],
  altTapsiriglar: (dto.SubTasks || dto.subTasks || []).map((s: any) => ({
    id: (s.Id || s.id || "").toString(),
    ad: s.Title || s.title || "",
    tamamlanib: s.IsCompleted ?? s.isCompleted ?? false,
    approvalStatus: s.ApprovalStatus || s.approvalStatus || "NotSubmitted",
    reviewerId: (s.ReviewerId || s.reviewerId)?.toString() || undefined,
    submittedById:
      (s.SubmittedById || s.submittedById)?.toString() || undefined,
    submittedAt: s.SubmittedAt || s.submittedAt || undefined,
    reviewedById:
      (s.ReviewedById || s.reviewedById)?.toString() || undefined,
    reviewedAt: s.ReviewedAt || s.reviewedAt || undefined,
    icraciId: (s.AssigneeId || s.assigneeId || "").toString() || undefined,
    icraciAd: s.AssigneeName || s.assigneeName || undefined,
    icraciLogin: s.AssigneeLogin || s.assigneeLogin || undefined,
    icracilar: (s.Assignees || s.assignees || []).map((a: any) => ({
      id: (a.UserId || a.userId || "").toString(),
      ad: a.FullName || a.fullName || "",
      login: a.Login || a.login || "",
    })),
    tamamlayanId: (s.CompletedById || s.completedById || "").toString() || undefined,
    tamamlayanAd: s.CompletedByName || s.completedByName || undefined,
    tamamlayanLogin: s.CompletedByLogin || s.completedByLogin || undefined,
  })),
});

// ANNOUNCEMENT MAPPER вЂ” backend AnnouncementDto в†’ frontend Elan
export const mapAnnouncementDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  baslig: dto.Title || dto.title || "",
  metn: dto.Text || dto.text || "",
  yaranmaTarixi:
    dto.CreatedAt || dto.createdAt
      ? formatApiDateTime(dto.CreatedAt || dto.createdAt)
      : "",
  oxuyanlar: dto.ReadByLogins || dto.readByLogins || [],
  alicilar:
    dto.IsForAll || dto.isForAll
      ? ("hamisi" as const)
      : dto.Recipients || dto.recipients || [],
  gonderenLogin: dto.CreatorLogin || dto.creatorLogin || "",
  gonderenAd: dto.CreatorLogin || dto.creatorLogin || "",
  gonderenRol: "",
  companyId: undefined as string | undefined,
  bolmeId: undefined as string | undefined,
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
const request = async (endpoint: string, options: RequestInit = {}) => {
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
  login: async (login: string, parol: string) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: login, password: parol }),
    }),
  register: async (dto: any) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(dto) }),
  logout: async () => request("/auth/logout", { method: "POST" }),
  me: async () => request("/auth/me"),
  changeCredentials: async (currentPassword: string, newUsername?: string, newPassword?: string) =>
    request("/auth/change-credentials", {
      method: "PUT",
      body: JSON.stringify({ currentPassword, newUsername, newPassword }),
    }),
};

// Д°STД°FADЖЏГ‡Д°LЖЏR
export const usersAPI = {
  getAll: async () => request("/users"),
  create: async (user: any) =>
    request("/users", { method: "POST", body: JSON.stringify(user) }),
  update: async (id: string, data: any) =>
    request(`/users/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: async (id: string) => request(`/users/${id}`, { method: "DELETE" }),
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
  create: async (task: any) => {
    const dto = {
      Title: task.tapsirigAdi,
      Note: task.qeyd || "",
      Priority: task.tecili ? 3 : 1,
      AssigneeIds: (task.secilmisShexsler || [])
        .map((s: any) => s.id)
        .filter(Boolean),
      Deadline: task.deadline
        ? new Date(task.deadline + "T00:00:00").toISOString()
        : null,
      Files: (task.fayllar || []).map((f: any) => ({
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
      Title: data.tapsirigAdi || data.Title || "",
      Note: data.qeyd ?? data.Note ?? "",
      Priority: data.tecili ? 3 : 1,
      Assignees: (data.secilmisShexsler || [])
        .filter((s: any) => s.id)
        .map((s: any) => ({ Id: s.id, IsNezaretci: s.nezaretci || false })),
      Deadline: data.deadline
        ? new Date(data.deadline + "T00:00:00").toISOString()
        : null,
      Files: (data.fayllar || []).map((f: any) => ({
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
  delegate: async (id: string, assigneeIds: string[]) => {
    requireTaskGuid(id);
    const result = await request(`/tasks/${id}/delegate`, {
      method: "POST",
      body: JSON.stringify({ AssigneeIds: assigneeIds }),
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
  reviewCompletion: async (id: string, approve: boolean) => {
    requireTaskGuid(id);
    return mapTaskDto(await request(`/tasks/${id}/completion-review`, {
      method: "PATCH", body: JSON.stringify({ Approve: approve }),
    }));
  },
  updateStatus: async (id: string, status: string) =>
    request(`/tasks/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(status),
    }),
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
  markAsRead: async (taskId: string) =>
    request(`/tasks/${taskId}/read`, { method: "POST" }),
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

// ELANLAR (Announcements)
export const elanlarAPI = {
  getAll: async () => {
    const data = await request("/announcements");
    return (data || []).map(mapAnnouncementDto);
  },
  getAllSent: async () => {
    const data = await request("/announcements/all");
    return (data || []).map(mapAnnouncementDto);
  },
  create: async (elan: any) => {
    const dto = {
      Title: elan.baslig,
      Text: elan.metn,
      IsForAll: elan.alicilar === "hamisi",
      RecipientLogins: elan.alicilar !== "hamisi" ? elan.alicilar : [],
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

// MГњЖЏSSД°SЖЏLЖЏR
export const mapMuessiseDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  ad: dto.Ad || dto.ad || "",
  adminLogin: dto.AdminUsername || dto.adminUsername || "",
  yaranmaTarixi:
    dto.YaranmaTarixi || dto.yaranmaTarixi
      ? new Date(dto.YaranmaTarixi || dto.yaranmaTarixi).toLocaleDateString(
          "az-AZ",
        )
      : "",
  userCount: dto.UserCount || dto.userCount || 0,
  bolmeCount: dto.BolmeCount || dto.bolmeCount || 0,
  logo: dto.Logo || dto.logo || undefined,
});

export const mapBolmeDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  ad: dto.Ad || dto.ad || "",
  companyId: (dto.MuessiseId || dto.muessiseId || "").toString(),
  adminLogin: dto.AdminUsername || dto.adminUsername || undefined,
  userCount: dto.UserCount || dto.userCount || 0,
});

export const muessiselerAPI = {
  getAll: async () => request("/muessiseler"),
  getById: async (id: string) => request(`/muessiseler/${id}`),
  create: async (dto: any) =>
    request("/muessiseler", { method: "POST", body: JSON.stringify(dto) }),
  update: async (id: string, dto: any) =>
    request(`/muessiseler/${id}`, { method: "PUT", body: JSON.stringify(dto) }),
  delete: async (id: string) =>
    request(`/muessiseler/${id}`, { method: "DELETE" }),
};

export const bolmelerAPI = {
  getAll: async (muessiseId?: string) =>
    request(muessiseId ? `/bolmeler?muessiseId=${muessiseId}` : "/bolmeler"),
  create: async (dto: any) =>
    request("/bolmeler", { method: "POST", body: JSON.stringify(dto) }),
  update: async (id: string, dto: any) =>
    request(`/bolmeler/${id}`, { method: "PUT", body: JSON.stringify(dto) }),
  delete: async (id: string) =>
    request(`/bolmeler/${id}`, { method: "DELETE" }),
};

// AKTД°VLД°K JURNALI
export const logsAPI = {
  getAll: async () => request("/activitylog"),
  create: async (log: any) =>
    request("/activitylog", { method: "POST", body: JSON.stringify(log) }),
};

// QEYDLЖЏR
const mapNoteDto = (dto: any) => ({
  id: (dto.Id || dto.id || "").toString(),
  metn: dto.Metn || dto.metn || "",
  notlar: dto.Notlar || dto.notlar || "",
  tamamlanib: dto.Tamamlanib ?? dto.tamamlanib ?? false,
  yaranmaTarixi: dto.YaranmaTarixi || dto.yaranmaTarixi || "",
  tarixAktiv: dto.TarixAktiv ?? dto.tarixAktiv ?? false,
  saatAktiv: dto.SaatAktiv ?? dto.saatAktiv ?? false,
  tarix: dto.Tarix || dto.tarix || undefined,
  saat: dto.Saat || dto.saat || undefined,
});

export const notesAPI = {
  getAll: async (_login: string) => {
    const data = await request("/notes");
    return (data || []).map(mapNoteDto);
  },
  create: async (_login: string, note: any) => {
    const dto = {
      Metn: note.metn || "",
      Notlar: note.notlar || "",
      Tamamlanib: note.tamamlanib ?? false,
      TarixAktiv: note.tarixAktiv ?? false,
      SaatAktiv: note.saatAktiv ?? false,
      Tarix: note.tarix || null,
      Saat: note.saat || null,
    };
    const result = await request("/notes", {
      method: "POST",
      body: JSON.stringify(dto),
    });
    return mapNoteDto(result);
  },
  update: async (_login: string, id: string, data: any) => {
    const dto = {
      Metn: data.metn || "",
      Notlar: data.notlar || "",
      Tamamlanib: data.tamamlanib ?? false,
      TarixAktiv: data.tarixAktiv ?? false,
      SaatAktiv: data.saatAktiv ?? false,
      Tarix: data.tarix || null,
      Saat: data.saat || null,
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
