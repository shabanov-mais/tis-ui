import { useState, useEffect, useRef } from "react";
import {
  canDelegateTaskTo,
  sortUsersByRank,
  usersAPI,
  favoritesAPI,
  taskFavoritesAPI,
  normalizeUserRole,
  mapUserDto,
  departmentsAPI,
  mapDepartmentDto,
  tasksAPI,
  recurrenceLabelAz,
  formatApiDateTime,
  getRoleDisplayName,
} from "../../services/api";
import {
  FaTimes,
  FaRegCircle,
  FaCheckCircle,
  FaCalendarAlt,
  FaPaperclip,
  FaTrash,
  FaPaperPlane,
  FaPlus,
  FaSearch,
  FaPencilAlt,
  FaCheckDouble,
  FaReply,
  FaArrowRight,
  FaStar,
  FaRegStar,
} from "react-icons/fa";
import type {
  NewTask,
  AssigneeStatus,
  TaskComment,
  SubTask,
} from "../TaskModal/TaskModal";
import { appAlert, appConfirm } from "../../services/dialogService";
import "./TaskSidePanel.css";

interface User {
  id?: string;
  login: string;
  password: string;
  role: string;
  fullName: string;
  companyId?: string;
  departmentId?: string;
  rank?: string;
  isMilitaryRank?: boolean;
  rankHierarchyOrder?: number;
}

interface TaskSidePanelProps {
  task: NewTask;
  currentUser: User;
  onClose: () => void;
  onUpdateTask: (
    task: NewTask,
    openPanel?: boolean,
    persistToApi?: boolean,
  ) => void;
  onDeleteTask: (taskId: string) => void;
  onTaskFavoriteChange?: (
    taskId: string,
    isFavorite: boolean,
  ) => void;
  sidebarCollapsed?: boolean;
}

function getMyStatus(task: NewTask, login: string): string {
  const people = Array.isArray(task.assignees)
    ? task.assignees
    : [];

  const s = people.find(
    (item) => item.login === login,
  );

  return (s as any)?.status || "gozlenir";
}

function mapCommentToMessage(
  comment: any,
  fallback: TaskComment,
): TaskComment {
  const fileName =
    comment.fileName ||
    comment.FileName;

  return {
    id: (
      comment.id ||
      comment.Id ||
      fallback.id
    ).toString(),

    authorLogin:
      comment.authorLogin ||
      comment.AuthorLogin ||
      fallback.authorLogin,

    authorName:
      comment.authorName ||
      comment.AuthorName ||
      fallback.authorName,

    text:
      comment.text ||
      comment.Text ||
      fallback.text,

    createdAt:
      comment.createdAt ||
      comment.CreatedAt
        ? formatApiDateTime(
            comment.createdAt || comment.CreatedAt,
          )
        : fallback.createdAt,

    file: fileName
      ? {
          name: fileName,
          size: Number(
            comment.fileSize ||
              comment.FileSize ||
              0,
          ),
          type:
            comment.contentType ||
            comment.ContentType ||
            "",
          base64:
            comment.base64Data ||
            comment.Base64Data ||
            "",
        }
      : fallback.file,
    replyToCommentId:
      comment.replyToCommentId ||
      comment.ReplyToCommentId ||
      undefined,
    replyToAuthorName:
      comment.replyToAuthorName ||
      comment.ReplyToAuthorName ||
      undefined,
    replyToText:
      comment.replyToText ||
      comment.ReplyToText ||
      undefined,
    readBy:
      comment.readBy ||
      comment.ReadBy ||
      fallback.readBy ||
      [],
    isDeleted:
      comment.isDeleted ??
      comment.IsDeleted ??
      fallback.isDeleted ??
      false,
  };
}

function TaskSidePanel({
  task,
  currentUser,
  onClose,
  onUpdateTask,
  onDeleteTask,
  onTaskFavoriteChange,
  sidebarCollapsed = false,
}: TaskSidePanelProps) {
  const [editingName, setEditingName] =
    useState(false);

  const [isClosing, setIsClosing] =
    useState(false);

  const [taskName, setTaskName] =
    useState(task.title);

  const [deadline, setDeadline] =
    useState(task.deadline);

  const [recurrence, setRecurrence] =
    useState(task.recurrence || "None");

  const [note, setNote] =
    useState(task.note);

  const [commentText, setCommentText] =
    useState("");

  const [newSubTaskTitle, setNewSubTaskTitle] =
    useState("");

  const [
    editingSubTaskId,
    setEditingSubTaskId,
  ] = useState<string | null>(null);

  const [
    editingSubTaskTitle,
    setEditingSubTaskTitle,
  ] = useState("");

  const [userSearch, setUserSearch] =
    useState("");

  const [delegationTargetIds, setDelegationTargetIds] =
    useState<string[]>([]);

  const [delegationSaving, setDelegationSaving] =
    useState(false);

  const [delegationUsersLoading, setDelegationUsersLoading] =
    useState(false);

  const [delegationError, setDelegationError] =
    useState("");

  const [subTaskAssigneeSelection, setSubTaskAssigneeSelection] =
    useState<Record<string, string[]>>({});

  // Alt tapşırıq icraçı seçim popup-ının açıq olduğu subtask id-si (state ilə
  // idarə olunur — "Yadda saxla"dan sonra re-render-də etibarlı bağlanır).
  const [openSubAssigneeDropdownId, setOpenSubAssigneeDropdownId] =
    useState<string | null>(null);

  // "Yadda saxla" geribildirimi: saxlama zamanı / uğurla bitəndə düymə vəziyyəti
  const [savingSubAssigneeId, setSavingSubAssigneeId] =
    useState<string | null>(null);
  const [savedSubAssigneeId, setSavedSubAssigneeId] =
    useState<string | null>(null);

  // İcra olunmuş alt tapşırıqlar bölməsinin açıq/bağlı vəziyyəti
  // (Dashboard-dakı completedOpen ilə eyni — default bağlı).
  const [completedSubsOpen, setCompletedSubsOpen] =
    useState(false);

  // Açılış anındakı oxunmamış alt tapşırıqlar — panelin özündə qırmızı vurğu
  // bu snapshot-dan görünür; tapşırıq açılanda backend/Dashboard təmizlənsə də
  // subtask genişləndirilənə qədər paneldə qırmızı qalır.
  const collectUnseenSubIds = (t: NewTask): Set<string> =>
    new Set(
      (t.subTasks ?? [])
        .filter(
          (s) =>
            Array.isArray(s.unreadByLogins) &&
            s.unreadByLogins.includes(currentUser.login),
        )
        .map((s) => s.id),
    );

  const [initialUnseenSubIds, setInitialUnseenSubIds] =
    useState<Set<string>>(() =>
      collectUnseenSubIds(task),
    );

  const [clearedUnseenSubIds, setClearedUnseenSubIds] =
    useState<Set<string>>(new Set());

  // Üzərinə kliklənib böyüdülmüş alt tapşırıq — tam mətn bir neçə sətirdə oxunur.
  const [expandedSubId, setExpandedSubId] =
    useState<string | null>(null);

  // Əsas tapşırığın adına kliklənəndə böyüdülmüş başlıq — tam mətn görünür.
  const [taskTitleExpanded, setTaskTitleExpanded] =
    useState(false);

  useEffect(() => {
    setExpandedSubId(null);
    setTaskTitleExpanded(false);
    setInitialUnseenSubIds(collectUnseenSubIds(task));
    setClearedUnseenSubIds(new Set());
  }, [task.id]);

  const [allUsers, setAllUsers] =
    useState<User[]>([]);

  const [favoriteIds, setFavoriteIds] =
    useState<string[]>([]);

  const [taskFavoriteIds, setTaskFavoriteIds] =
    useState<string[]>([]);

  const [candidateUsers, setCandidateUsers] =
    useState<User[]>([]);

  const [departments, setDepartments] =
    useState<
      { id: string; name: string }[]
    >([]);

  const [
    editingMsgId,
    setEditingMsgId,
  ] = useState<string | null>(null);

  const [replyingTo, setReplyingTo] =
    useState<TaskComment | null>(null);

  const [isExecutionModalOpen, setIsExecutionModalOpen] =
    useState(false);

  const [
    executionModalMode,
    setExecutionModalMode,
  ] = useState<
    "icra" | "tamamla"
  >("icra");

  const [
    executionFile,
    setExecutionFile,
  ] = useState<{
    name: string;
    size: number;
    type: string;
    base64: string;
  } | null>(null);

  const executionFileRef =
    useRef<HTMLInputElement>(null);

  const messagesEndRef =
    useRef<HTMLDivElement>(null);

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const msgFileInputRef =
    useRef<HTMLInputElement>(null);

  const msgInputRef =
    useRef<HTMLInputElement>(null);

  const isOwner =
    task.creatorLogin ===
    currentUser.login;

  const people = Array.isArray(
    task.assignees,
  )
    ? task.assignees
    : [];

  const subs = Array.isArray(
    task.subTasks,
  )
    ? task.subTasks
    : [];

  // Aktiv alt tapşırıqlar əsas siyahıda, icra olunmuşlar ayrıca bölmədədir
  // (əsas tapşırıqlardakı aktiv/tamamlanmış bölgüsü ilə eyni məntiq).
  const activeSubs = subs.filter((sub) => !sub.isCompleted);
  const completedSubs = subs.filter((sub) => sub.isCompleted);

  const getSubTaskAssignees = (
    sub: SubTask,
  ) => Array.isArray(sub.assignees)
    ? sub.assignees
    : sub.assigneeId
      ? [{
          id: sub.assigneeId,
          name: sub.assigneeName || "",
          login: sub.assigneeLogin || "",
        }]
      : [];

  const getSubTaskAssigneeIds = (
    sub: SubTask,
  ) => subTaskAssigneeSelection[sub.id] ??
    getSubTaskAssignees(sub).map(assignee => assignee.id);

  const isAssignee =
    people.some(
      (s) =>
        s.login ===
          currentUser.login &&
        !s.isInformational,
    );

  const isObserver =
    people.some(
      (s) =>
        s.login ===
          currentUser.login &&
        (s as any).isObserver,
    );

  // Admin roles delegate by administrative rank; an Employee assignee with a
  // military rank also sees the panel — canDelegateTaskTo then filters the
  // targets to lower-ranked colleagues in the same department.
  const isDelegationMode =
    !isOwner &&
    !isObserver &&
    isAssignee &&
    (["SuperAdmin", "Admin", "DepartmentAdmin"].includes(currentUser.role) ||
      (currentUser.role === "Employee" &&
        currentUser.isMilitaryRank === true));

  const myStatus =
    getMyStatus(
      task,
      currentUser.login,
    );

  // Yönləndirmə heç kimin statusunu dəyişmir: hər icraçı öz statusu ilə
  // qalır (yönləndirən də, yeni icraçı da cari sayılır).
  const currentAssignees =
    task.currentAssignees?.length
      ? task.currentAssignees
      : (task.assignees ?? []).slice(-1);
  const isCurrentAssignee = currentAssignees.some(
    (s) => s.login === currentUser.login,
  );
  const canTakeIntoExecution =
    myStatus === "gozlenir" && isCurrentAssignee;
  const canSubmitTaskCompletion =
    !task.isCompleted &&
    ["NotSubmitted", "Returned", "Approved"].includes(
      task.completionApprovalStatus || "NotSubmitted",
    );
  // Müəssisə rəhbəri (Admin rolu) tapşırığı dərhal, sualsız və
  // icraya götürmə validasiyası olmadan tamamlaya bilir.
  const isDirectCompleter = currentUser.role === "Admin";
  // Tapşırığı yaradan da öz tapşırığını Admin kimi birbaşa tamamlaya bilir —
  // icraçının tamamlanmanı təsdiqə göndərməsini gözləməyə ehtiyac yoxdur.
  const canDirectCompleteTask = isDirectCompleter || isOwner;
  // Tapşırığı icraya götürmədən ("gozlenir") tamamlamaq olmaz;
  // rəhbər tərəfindən qaytarılmış (Returned) tamamlanma yenidən göndərilə bilər.
  const canMarkTaskComplete =
    !task.isCompleted &&
    (canDirectCompleteTask ||
      (isCurrentAssignee &&
        (myStatus === "icrada" ||
          (myStatus === "tamamlandi" && canSubmitTaskCompletion))));
  // Tamamlanmanı təhvil verən özü təsdiq gözləyərkən icranı geri götürə
  // bilməz (əvvəlcə tamamlanmanı geri götürməlidir); digər icraçı və
  // Returned halında öz statusunu geri götürə bilər.
  const canRevertExecution =
    isCurrentAssignee &&
    myStatus === "icrada" &&
    (((task.completionApprovalStatus || "NotSubmitted") !== "AwaitingApproval") ||
      task.completionSubmittedById !== currentUser.id) &&
    !(
      (task.completionApprovalStatus || "NotSubmitted") === "Approved" &&
      task.isCompleted
    );
  const canWithdrawCompletion =
    myStatus === "tamamlandi" &&
    task.completionApprovalStatus === "AwaitingApproval" &&
    (!task.completionSubmittedById || task.completionSubmittedById === currentUser.id);

  // Tamamlanma təsdiq gözləyirsə, yaradan (və tamamlanmanı təhvil verənin
  // birbaşa göndərəni) icraçının göndərdiyini qəbul etməyə bilər. Yaradıcısından
  // birbaşa alan yönləndirici istisnadır — Dashboard-dakı köhnə ✓/× qaydası ilə eyni.
  const isDirectRecipientOfCreator = (task.routingHistory ?? []).some(
    (step) =>
      step.fromLogin?.toLowerCase() === task.creatorLogin?.toLowerCase() &&
      step.recipients.some(
        (r) => r.login?.toLowerCase() === currentUser.login?.toLowerCase(),
      ),
  );
  const canReviewTaskCompletion =
    task.completionApprovalStatus === "AwaitingApproval" &&
    (isOwner ||
      (!isDirectRecipientOfCreator &&
        !!task.completionSubmittedById &&
        (task.routingHistory ?? []).some(
          (step) =>
            step.fromLogin === currentUser.login &&
            step.recipients.some(
              (r) =>
                r.userId?.toLowerCase() ===
                task.completionSubmittedById?.toLowerCase(),
            ),
        )));

  // Mənim bütün yönləndirmələrimin ünvanları — delegation panelində
  // seçilmiş kimi qalır, klikləsə həmin şəxs üçün geri götürülür
  // (sonrakı addımlar buna mane olmur).
  const routingSteps = task.routingHistory ?? [];
  const myDelegatedLogins = new Set(
    routingSteps
      .filter((s) => s.fromUserId === currentUser.id)
      .flatMap((s) => s.recipients.map((r) => r.login)),
  );

  /* =========================================================
     ALT TAPŞIRIQ MƏNƏ AİDDİRMİ?
     ========================================================= */

  const isMySubTask = (
    sub: SubTask,
  ): boolean => {
    return getSubTaskAssignees(sub).some(
      (assignee) =>
        (!!currentUser.id &&
          assignee.id === currentUser.id) ||
        (!!assignee.login &&
          assignee.login === currentUser.login),
    );
  };

  // Yumşaq bağlanma
  const requestClose = () => {
    if (isClosing) return;

    setIsClosing(true);

    setTimeout(
      onClose,
      240,
    );
  };

  const overlayClass =
    `tsp-overlay${
      isClosing
        ? " closing"
        : ""
    }`;

  /* =========================================================
     TASK DƏYİŞƏNDƏ PANEL STATE-LƏRİNİ YENİLƏ
     ========================================================= */

  useEffect(() => {
  setTaskName(
    task.title,
  );

  setDeadline(
    task.deadline,
  );

  setRecurrence(
    task.recurrence || "None",
  );

  setNote(
    task.note,
  );

  const currentLogin =
    currentUser.login;

  const oldTaskUnread =
    Array.isArray(
      task.unreadByLogins,
    )
      ? task.unreadByLogins
      : [];

  const updatedTaskUnread =
    oldTaskUnread.filter(
      (login) =>
        login !==
        currentLogin,
    );

  /*
   * Tapşırıq açılanda cari istifadəçinin oxunmamış bildirişləri təmizlənir:
   * əsas tapşırıq + ona təyin olunmuş alt tapşırıqlar. Backend markAsRead
   * ilə də "görülüb" yazılır — yanıb-sönmə ilk girişdən sonra dayanır.
   * Panelin özündə qırmızı vurğu açılış snapshot-ı ilə qalır.
   */
  const oldSubs =
    Array.isArray(
      task.subTasks,
    )
      ? task.subTasks
      : [];

  let subUnreadChanged =
    false;

  const updatedSubs =
    oldSubs.map(
      (sub: any) => {
        const unread =
          Array.isArray(
            sub?.unreadByLogins,
          )
            ? sub.unreadByLogins
            : [];

        if (
          !unread.includes(
            currentLogin,
          )
        ) {
          return sub;
        }

        subUnreadChanged =
          true;

        return {
          ...sub,

          unreadByLogins:
            unread.filter(
              (login: string) =>
                login !==
                currentLogin,
            ),
        };
      },
    );

  const taskUnreadChanged =
    oldTaskUnread.length !==
    updatedTaskUnread.length;

  if (
    taskUnreadChanged ||
    subUnreadChanged
  ) {
    const updatedTask:
      NewTask = {
        ...task,

        unreadByLogins:
          updatedTaskUnread,

        subTasks:
          updatedSubs,

        hasNewMessage:
          false,
      };

    tasksAPI
      .markAsRead(
        task.id,
      )
      .catch(() => {});

    onUpdateTask(
      updatedTask,
      false,
      false,
    );
  }
}, [
  task.id,
  currentUser.login,
]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [task.comments]);

  // Alt tapşırıq icraçı seçim popup-ı (details) kənara kliklənəndə bağlanır.
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (!target.closest("details.tsp-sub-assignee-dropdown")) {
        setOpenSubAssigneeDropdownId(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  /* =========================================================
     BÖLMƏLƏR
     ========================================================= */

  useEffect(() => {
    departmentsAPI
      .getAll()
      .then((data: any[]) => {
        setDepartments(
          (data || [])
            .map(mapDepartmentDto)
            .map(
              (b: any) => ({
                id: b.id,
                name: b.name,
              }),
            ),
        );
      })
      .catch(() => {});
  }, []);

  /* =========================================================
     USERS
     ========================================================= */

  useEffect(() => {
    setDelegationUsersLoading(true);
    setDelegationError("");
    usersAPI
      .getAll()
      .then((data: any[]) => {
        const users: User[] =
          (data || [])
            .map(mapUserDto);
        setCandidateUsers(users);
        const assigner = users.find((u) =>
          (currentUser.id && u.id === currentUser.id) || u.login === currentUser.login,
        ) || currentUser;

        const filtered =
          users.filter(
            (u) => {
              return (
                u.login !== currentUser.login &&
                canDelegateTaskTo(assigner, u)
              );
            },
          );

        setAllUsers(
          filtered,
        );

        favoritesAPI
          .getMine()
          .then((ids) => setFavoriteIds((ids || []).map(String)))
          .catch(() => setFavoriteIds([]));

        taskFavoritesAPI
          .getMine()
          .then((ids) => setTaskFavoriteIds((ids || []).map(String)))
          .catch(() => setTaskFavoriteIds([]));
      })
      .catch((error) => {
        setAllUsers([]);
        setCandidateUsers([]);
        setDelegationError(
          error instanceof Error
            ? error.message
            : "İstifadəçilər yüklənmədi.",
        );
      })
      .finally(() => setDelegationUsersLoading(false));
  }, [
    currentUser,
  ]);

  // Default görünürlük: Admin üçün yalnız bölmə rəhbərləri, SuperAdmin üçün
  // yalnız müəssisə rəhbərləri; digər rollarda delegasiya edilə bilən hamı
  // (şöbə rəisinin öz bölməsi və s.) birbaşa altındakı sayılır. Axtarışda
  // isə delegasiya hüququ olan bütün hovuzda axtarılır. Tapşırığın mövcud
  // icraçısı (favorit olmasa belə) hovuzda olmasa da həm default siyahıda,
  // həm axtarışda görünür.
  // Favoritlər defaultda üstə göstərilir.
  const viewerRole = normalizeUserRole(currentUser.role);
  const isDirectForViewer = (user: User) => {
    if (viewerRole === "Admin") return normalizeUserRole(user.role) === "DepartmentAdmin";
    if (viewerRole === "SuperAdmin") return normalizeUserRole(user.role) === "Admin";
    return true;
  };
  const isFavoriteUser = (user: User) => Boolean(user.id && favoriteIds.includes(user.id));

  const filteredUsers = (() => {
    const assigneeUsers: User[] = [];
    for (const person of people) {
      if (!person.login || allUsers.some((u) => u.login === person.login)) continue;
      const found = candidateUsers.find((u) => u.login === person.login);
      if (found) assigneeUsers.push(found);
      else assigneeUsers.push({
        id: person.id,
        login: person.login,
        password: "",
        role: "",
        fullName: person.fullName,
      });
    }
    const pool = [...allUsers, ...assigneeUsers];

    const filtered = pool.filter((u) => {
      if (u.login === task.creatorLogin) return false;

      if (
        isDelegationMode &&
        (!u.id ||
          (people.some((person) => person.login === u.login) &&
            !myDelegatedLogins.has(u.login)))
      ) {
        return false;
      }

      if (userSearch.trim()) {
        return u.fullName
          .toLocaleLowerCase("az-AZ")
          .includes(userSearch.toLocaleLowerCase("az-AZ"));
      }

      return isDirectForViewer(u) || isFavoriteUser(u) || people.some((person) => person.login === u.login);
    });

    // Rütbə üzrə yuxarıdan aşağıya (HierarchyOrder azalan)
    const byRank = sortUsersByRank(filtered);

    if (userSearch.trim()) return byRank;

    return [
      ...byRank.filter(isFavoriteUser),
      ...byRank.filter((u) => !isFavoriteUser(u)),
    ];
  })();

  /* =========================================================
     TASK ADI
     ========================================================= */

  const handleNameSave =
    () => {
      if (
        taskName.trim() &&
        taskName !==
          task.title
      ) {
        onUpdateTask({
          ...task,
          title:
            taskName.trim(),
        });
      }

      setEditingName(
        false,
      );
    };

  /* =========================================================
     DEADLINE
     ========================================================= */

  const handleDeadlineChange =
    (value: string) => {
      setDeadline(value);

      onUpdateTask({
        ...task,
        deadline:
          value,
      });
    };

  const handleRecurrenceChange =
    (value: string) => {
      setRecurrence(value);

      onUpdateTask({
        ...task,
        recurrence:
          value,
      });
    };

  /* =========================================================
     QEYD
     ========================================================= */

  const handleNoteSave =
    () => {
      if (!isOwner) return;

      if (
        note !==
        task.note
      ) {
        onUpdateTask({
          ...task,
          note,
        });
      }
    };

  const handleNoteKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isOwner || e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault();
    handleNoteSave();
    e.currentTarget.blur();
  };

  /* =========================================================
     FAVORİT TASK (şəxsi — hər istifadəçi özü üçün)
     ========================================================= */

  const handleTaskFavoriteToggle = async () => {
    if (!task.id) return;
    const taskId = task.id;
    const isFavorite = taskFavoriteIds.includes(taskId);
    setTaskFavoriteIds((prev) =>
      isFavorite ? prev.filter((id) => id !== taskId) : [...prev, taskId],
    );
    // Əsas siyahıdakı favorit vəziyyəti də sinxron yenilənsin ki,
    // tapşırıq bağlanandan sonra dərhal ən üstdə görünsün.
    onTaskFavoriteChange?.(taskId, !isFavorite);
    try {
      if (isFavorite) await taskFavoritesAPI.remove(taskId);
      else await taskFavoritesAPI.add(taskId);
    } catch {
      setTaskFavoriteIds((prev) =>
        isFavorite ? [...prev, taskId] : prev.filter((id) => id !== taskId),
      );
      onTaskFavoriteChange?.(taskId, isFavorite);
    }
  };

  /* =========================================================
     TAMAMLA
     ========================================================= */

  // Müəssisə rəhbəri üçün birbaşa tamamlama: modal sualı və status
  // validasiyaları yoxdur — bir kliklə tamamlanır.
  const handleDirectComplete = async () => {
    if (!canDirectCompleteTask || task.isCompleted) return;
    try {
      await tasksAPI.complete(task.id, true);
      onUpdateTask(await tasksAPI.getById(task.id));
    } catch (error) {
      void appAlert(error instanceof Error ? error.message : "Tapşırıq tamamlanmadı.");
    }
  };

  const handleComplete =
    async () => {
      if (canDirectCompleteTask) {
        await handleDirectComplete();
        return;
      }
      if (isOwner || !isAssignee || task.completionApprovalStatus === "AwaitingApproval" || task.completionApprovalStatus === "Approved")
        return;
      try {
        const updated = await tasksAPI.submitCompletion(task.id);
        onUpdateTask(updated);
      } catch (error) {
        void appAlert(error instanceof Error ? error.message : "Tapşırıq təsdiqə göndərilmədi.");
      }
    };

  /* =========================================================
     İCRAÇI ƏLAVƏ / SİL
     ========================================================= */

  const toggleFavorite = async (user: User) => {
    if (!user.id) return;
    const userId = user.id;
    const isFavorite = favoriteIds.includes(userId);
    setFavoriteIds((prev) => isFavorite ? prev.filter((id) => id !== userId) : [...prev, userId]);
    try {
      if (isFavorite) await favoritesAPI.remove(userId);
      else await favoritesAPI.add(userId);
    } catch {
      setFavoriteIds((prev) => isFavorite ? [...prev, userId] : prev.filter((id) => id !== userId));
    }
  };

  const toggleAssignee =
    (user: User) => {
      if (
        !isOwner &&
        !isObserver
      ) {
        return;
      }

      if (
        user.login ===
        task.creatorLogin
      ) {
        return;
      }

      const exists =
        people.some(
          (s) =>
            s.login ===
            user.login,
        );

      let updated:
        AssigneeStatus[];

      if (exists) {
        updated =
          people.filter(
            (s) =>
              s.login !==
              user.login,
          );
      } else {
        updated = [
          ...people,

          {
            id: user.id,
            login:
              user.login,
            fullName:
              user.fullName,
            isCompleted:
              false,
          },
        ];
      }

      onUpdateTask({
        ...task,
        assignees:
          updated,
      });
    };

  const toggleDelegationTarget = (user: User) => {
    const userId = user.id;
    if (!isDelegationMode || !userId) return;

    setDelegationError("");
    setDelegationTargetIds((selected) =>
      selected.includes(userId)
        ? selected.filter((id) => id !== userId)
        : [...selected, userId],
    );
  };

  const handleDelegateTask = async () => {
    if (
      !isDelegationMode ||
      delegationTargetIds.length === 0 ||
      delegationSaving
    ) {
      return;
    }

    setDelegationSaving(true);
    setDelegationError("");
    try {
      const delegatedTask = await tasksAPI.delegate(
        task.id,
        delegationTargetIds,
      );
      onUpdateTask(delegatedTask, false, false);
      setDelegationTargetIds([]);
      setUserSearch("");
    } catch (error) {
      setDelegationError(
        error instanceof Error
          ? error.message
          : "Tapşırıq yönləndirilmədi.",
      );
    } finally {
      setDelegationSaving(false);
    }
  };

  const handleWithdrawDelegationForUser = async (user: User) => {
    if (!user.id || delegationSaving) return;

    setDelegationSaving(true);
    setDelegationError("");
    try {
      const updatedTask = await tasksAPI.withdrawDelegation(task.id, user.id);
      onUpdateTask(updatedTask, false, false);
      setDelegationTargetIds([]);
    } catch (error) {
      setDelegationError(
        error instanceof Error
          ? error.message
          : "Yönləndirmə geri götürülmədi.",
      );
    } finally {
      setDelegationSaving(false);
    }
  };

  // 👤 İcraçılar panelində ada klikləmək nəzarətçiliyi dəyişir
  const handleToggleObserver = async (person: AssigneeStatus) => {
    if (!person.id || delegationSaving) return;

    setDelegationSaving(true);
    try {
      const updatedTask = await tasksAPI.toggleObserver(task.id, person.id);
      onUpdateTask(updatedTask, false, false);
    } catch (error) {
      void appAlert(
        error instanceof Error
          ? error.message
          : "Nəzarətçi statusu dəyişdirilmədi.",
      );
    } finally {
      setDelegationSaving(false);
    }
  };

  const renderDelegationPanel = () => {
    if (!isDelegationMode) return null;

    return (
      <div className="tsp-section tsp-user-section">
        <div className="tsp-section-header">
          <span>İcraçılara yönləndir</span>
        </div>
        <p className="tsp-delegation-hint">
          Siyahıda səlahiyyətinizə uyğun aşağı vəzifəli şəxslər göstərilir.
        </p>
        <div className="tsp-user-search">
          <FaSearch className="tsp-user-search-icon" />
          <input
            type="text"
            placeholder="Ad axtar..."
            value={userSearch}
            onChange={(event) => setUserSearch(event.target.value)}
          />
        </div>
        <div className="tsp-user-list">
          {delegationUsersLoading ? (
            <p className="tsp-empty-sm">İstifadəçilər yüklənir...</p>
          ) : filteredUsers.length === 0 ? (
            <p className="tsp-empty-sm">
              Yönləndirilə bilən istifadəçi tapılmadı
            </p>
          ) : (
            filteredUsers.map((user) => {
              const isSelected = Boolean(
                user.id && delegationTargetIds.includes(user.id),
              );
              // Mənim yönləndirdiyim şəxs — klikləsə yönləndirmə geri götürülür
              const isDelegated = myDelegatedLogins.has(user.login);
              const delegatedPerson = isDelegated
                ? people.find((p) => p.login === user.login)
                : undefined;
              const isDelegatedObserver =
                isDelegated && Boolean((delegatedPerson as any)?.isObserver);
              const departmentName = getDepartmentName(user.departmentId);

              return (
                <div
                  key={user.login}
                  className={`tsp-user-card-sm${isSelected || (isDelegated && !isDelegatedObserver) ? " selected" : ""}${isDelegatedObserver ? " observer" : ""}`}
                  title={
                    isDelegatedObserver
                      ? "Nəzarətçi — çıxartmaq üçün klikləyin (yönləndirmə geri götürüləcək)"
                      : isDelegated
                        ? "İcraçı — çıxartmaq üçün klikləyin (yönləndirmə geri götürüləcək)"
                        : "İcraçı seçmək üçün klikləyin"
                  }
                  onClick={() =>
                    isDelegated
                      ? void handleWithdrawDelegationForUser(user)
                      : toggleDelegationTarget(user)
                  }
                >
                  <div className="tsp-user-card-sm-avatar">
                    {user.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="tsp-user-card-sm-info">
                    <span className="tsp-user-card-sm-name">
                      {user.fullName}
                    </span>
                    <span className="tsp-user-card-sm-meta">
                      {getRoleDisplayName(user.role)}
                      {user.rank ? ` • ${user.rank}` : ""}
                      {departmentName ? ` • ${departmentName}` : ""}
                    </span>
                  </div>
                  {normalizeUserRole(user.role) !== "DepartmentAdmin" && (
                    <button
                      type="button"
                      className={`tsp-user-fav-btn${user.id && favoriteIds.includes(user.id) ? " active" : ""}`}
                      title={user.id && favoriteIds.includes(user.id) ? "Favoritlərdən çıxar" : "Favoritlərə əlavə et"}
                      onClick={(e) => { e.stopPropagation(); void toggleFavorite(user); }}
                    >
                      {user.id && favoriteIds.includes(user.id) ? <FaStar /> : <FaRegStar />}
                    </button>
                  )}
                  <div
                    className={`tsp-user-card-sm-check${
                      isSelected || isDelegated ? " active" : ""
                    }`}
                  >
                    {isDelegatedObserver ? (
                      <span className="tsp-nezaretci-n">N</span>
                    ) : isSelected || isDelegated ? (
                      <FaCheckCircle />
                    ) : (
                      <FaRegCircle />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
        {delegationError && (
          <p className="tsp-delegation-error">{delegationError}</p>
        )}
        <div className="tsp-delegation-actions">
          <button
            type="button"
            className="tsp-delegation-submit"
            disabled={
              delegationSaving ||
              delegationUsersLoading ||
              delegationTargetIds.length === 0
            }
            onClick={handleDelegateTask}
          >
            {delegationSaving
              ? "Yönləndirilir..."
              : `Yönləndir (${delegationTargetIds.length})`}
          </button>

        </div>
      </div>
    );
  };

  /* =========================================================
     İCRA FAYLI
     ========================================================= */

  const handleExecutionFileSelect =
    async (
      e: React.ChangeEvent<HTMLInputElement>,
    ) => {
      const file =
        e.target.files?.[0];

      if (!file)
        return;

      if (
        file.size >
        5 * 1024 * 1024
      ) {
        void appAlert(
          "Fayl 5MB-dan böyükdür",
        );
        return;
      }

      const base64 =
        await new Promise<string>(
          (resolve) => {
            const reader =
              new FileReader();

            reader.onload =
              () =>
                resolve(
                  reader.result as string,
                );

            reader.readAsDataURL(
              file,
            );
          },
        );

      setExecutionFile({
        name:
          file.name,
        size:
          file.size,
        type:
          file.type,
        base64,
      });

      e.target.value =
        "";
    };

  /* =========================================================
     İCRA / TAMAMLA TƏSDİQİ
     ========================================================= */

  const handleConfirmExecution =
    async () => {
      const nextStatus:
        | "gozlenir"
        | "icrada"
        | "tamamlandi" =
        executionModalMode ===
        "tamamla"
          ? "tamamlandi"
          : "icrada";

      const updatedAssignees:
        AssigneeStatus[] =
        people.map(
          (s) =>
            s.login ===
            currentUser.login
              ? {
                  ...s,
                  status:
                    nextStatus,
                }
              : s,
        );
      const currentUserAssignee =
        updatedAssignees.find(
          (person) =>
            person.login === currentUser.login,
        );
      const activeCurrentAssignee =
        task.currentAssignees?.find((person) =>
          updatedAssignees.some(
            (updatedPerson) =>
              updatedPerson.login === person.login &&
              updatedPerson.status === "icrada",
          ),
        ) ||
        updatedAssignees.find(
          (person) => person.status === "icrada",
        );
      const nextCurrentAssignee =
        nextStatus === "icrada"
          ? currentUserAssignee
          : activeCurrentAssignee;

      let updatedFiles =
        [
          ...(task.files ||
            []),
        ];

      if (executionFile) {
        updatedFiles =
          [
            ...updatedFiles,
            executionFile,
          ];
      }

      const statusText =
        nextStatus ===
        "icrada"
          ? `✅ ${currentUser.fullName} tapşırığı icraya götürdü`
          : `✅✅ ${currentUser.fullName} tapşırığı tamamlanma üçün təqdim etdi`;

      const statusMsg:
        TaskComment = {
          id:
            Date.now().toString(),
          authorLogin:
            currentUser.login,
          authorName:
            currentUser.fullName,
          text:
            statusText,
          createdAt:
            new Date().toLocaleString(
              "az-AZ",
            ),
        };

      onUpdateTask({
        ...task,
        assignees:
          updatedAssignees,
        currentAssignees:
          nextCurrentAssignee
            ? [nextCurrentAssignee]
            : task.currentAssignees,
        files:
          updatedFiles,
        comments:
          [
            ...(task.comments ||
              []),
            statusMsg,
          ],
      });

      const backendStatus =
        nextStatus ===
        "icrada"
          ? 1
          : 2;

      try {
        await tasksAPI.updateStatus(task.id, backendStatus as any);
        if (nextStatus === "tamamlandi") {
          const submittedTask = await tasksAPI.submitCompletion(task.id);
          onUpdateTask(submittedTask, false, false);
        }
      } catch (error) {
        void appAlert(error instanceof Error ? error.message : "Tapşırıq təsdiqə göndərilmədi.");
      }

      tasksAPI
        .addComment(
          task.id,
          statusText,
        )
        .catch(() => {});

      setIsExecutionModalOpen(
        false,
      );

      setExecutionFile(
        null,
      );
    };

  const handleRevertExecution = async () => {
    if (!canRevertExecution) return;
    if (!(await appConfirm("İcraya götürməni geri götürmək istəyirsiniz? Tapşırıq yenidən gözləyir vəziyyətinə düşəcək."))) return;

    const updatedAssignees: AssigneeStatus[] = people.map((s) =>
      s.login === currentUser.login ? { ...s, status: "gozlenir" as const } : s,
    );
    const revertMsg: TaskComment = {
      id: Date.now().toString(),
      authorLogin: currentUser.login,
      authorName: currentUser.fullName,
      text: `↩️ ${currentUser.fullName} icraya götürməni geri götürdü`,
      createdAt: new Date().toLocaleString("az-AZ"),
    };

    onUpdateTask({
      ...task,
      assignees: updatedAssignees,
      currentAssignees: task.currentAssignees?.filter((a) => a.login !== currentUser.login),
      comments: [...(task.comments || []), revertMsg],
    });

    try {
      await tasksAPI.updateStatus(task.id, 0);
      tasksAPI.addComment(task.id, revertMsg.text).catch(() => {});
    } catch (error) {
      void appAlert(error instanceof Error ? error.message : "Status geri götürülmədi.");
      try {
        onUpdateTask(await tasksAPI.getById(task.id));
      } catch { /* ignore */ }
    }
  };

  const handleWithdrawCompletion = async () => {
    if (!canWithdrawCompletion) return;
    if (!(await appConfirm("Tamamlamanı geri götürmək istəyirsiniz? Tapşırıq yenidən icrada olacaq və rəhbərin təsdiqinə göndərilməyəcək."))) return;

    const revertMsg: TaskComment = {
      id: Date.now().toString(),
      authorLogin: currentUser.login,
      authorName: currentUser.fullName,
      text: `↩️ ${currentUser.fullName} tamamlamanı geri götürdü`,
      createdAt: new Date().toLocaleString("az-AZ"),
    };

    try {
      const updated = await tasksAPI.withdrawCompletion(task.id);
      onUpdateTask({ ...updated, comments: [...(updated.comments || []), revertMsg] });
      tasksAPI.addComment(task.id, revertMsg.text).catch(() => {});
    } catch (error) {
      void appAlert(error instanceof Error ? error.message : "Tamamlanma geri götürülmədi.");
    }
  };

  // Tapşırığı təyin edən şəxs icraçının göndərdiyi tamamlanmanı qəbul etmir —
  // tapşırıq düzəliş üçün icraçıya qaytarılır (backend: reviewCompletion(false)).
  const handleRejectCompletion = async () => {
    if (!canReviewTaskCompletion) return;
    if (!(await appConfirm("İcraçının göndərdiyi tamamlanmanı qəbul etmirsiniz? Tapşırıq düzəliş üçün icraçıya qaytarılacaq."))) return;

    try {
      const updated = await tasksAPI.reviewCompletion(task.id, false);
      onUpdateTask(updated);
    } catch (error) {
      void appAlert(error instanceof Error ? error.message : "Tamamlanma qəbul edilmədi.");
    }
  };

  /* =========================================================
     FAYL ƏLAVƏ
     ========================================================= */

  const handleFileAdd =
    async (
      e: React.ChangeEvent<HTMLInputElement>,
    ) => {
      const file =
        e.target.files?.[0];

      if (!file)
        return;

      if (
        file.size >
        2 * 1024 * 1024
      ) {
        void appAlert(
          "Fayl 2MB-dan böyükdür",
        );
        return;
      }

      const base64 =
        await new Promise<string>(
          (resolve) => {
            const reader =
              new FileReader();

            reader.onload =
              () =>
                resolve(
                  reader.result as string,
                );

            reader.readAsDataURL(
              file,
            );
          },
        );

      onUpdateTask({
        ...task,
        files:
          [
            ...(task.files ||
              []),
            {
              name:
                file.name,
              size:
                file.size,
              type:
                file.type,
              base64,
            },
          ],
      });

      e.target.value =
        "";
    };

  const handleFileRemove =
    (index: number) => {
      onUpdateTask({
        ...task,
        files:
          (
            task.files ||
            []
          ).filter(
            (_, i) =>
              i !== index,
          ),
      });
    };

  /* =========================================================
     MESAJ GÖNDƏR
     ========================================================= */

  const handleSendMessage =
    async () => {
      if (
        !commentText.trim()
      )
        return;

      if (
        editingMsgId
      ) {
        try {
          const result =
            await tasksAPI.editComment(
              task.id,
              editingMsgId,
              commentText.trim(),
            );

          const updated =
            (
              task.comments ||
              []
            ).map(
              (m) =>
                m.id ===
                editingMsgId
                  ? {
                      ...mapCommentToMessage(
                        result,
                        m,
                      ),
                      isEdited:
                        true,
                    }
                  : m,
            );

          onUpdateTask(
            {
              ...task,
              comments:
                updated,
            },
            false,
            false,
          );

          setEditingMsgId(
            null,
          );

          setCommentText(
            "",
          );
        } catch (
          error
        ) {
          void appAlert(
            error instanceof Error
              ? error.message
              : "Mesaj yenilənmədi.",
          );
        }

        return;
      }

      const newMsg:
        TaskComment = {
          id:
            Date.now().toString(),
          authorLogin:
            currentUser.login,
          authorName:
            currentUser.fullName,
          text:
            commentText.trim(),
          createdAt:
            new Date().toLocaleString(
              "az-AZ",
            ),
          replyToCommentId:
            replyingTo?.id,
          replyToAuthorName:
            replyingTo?.authorName,
          replyToText:
            replyingTo?.text,
        };

      try {
        const result =
          await tasksAPI.addComment(
            task.id,
            commentText.trim(),
            undefined,
            replyingTo?.id,
          );

        const savedMessage =
          mapCommentToMessage(
            result,
            newMsg,
          );

        const participants =
          [
            task.creatorLogin,
            ...people.map(
              (s) =>
                s.login,
            ),
          ].filter(
            (login) =>
              login !==
              currentUser.login,
          );

        onUpdateTask({
          ...task,
          comments:
            [
              ...(task.comments ||
                []),
              savedMessage,
            ],
          hasNewMessage:
            true,
          unreadByLogins:
            participants,
        });

        setCommentText(
          "",
        );
        setReplyingTo(null);
      } catch (
        error
      ) {
        void appAlert(
          error instanceof Error
            ? error.message
            : "Mesaj göndərilmədi.",
        );
      }
    };

  const handleStartEdit =
    (m: TaskComment) => {
      setReplyingTo(null);
      setEditingMsgId(
        m.id,
      );

      setCommentText(
        m.text,
      );

      setTimeout(
        () =>
          msgInputRef.current?.focus(),
        50,
      );
    };

  const handleReplyToMessage =
    (m: TaskComment) => {
      setEditingMsgId(null);
      setReplyingTo(m);
      setCommentText("");
      setTimeout(
        () => msgInputRef.current?.focus(),
        50,
      );
    };

  const handleDeleteMessage =
    async (message: TaskComment) => {
      if (!(await appConfirm("Bu mesajı silmək istəyirsiniz?")))
        return;

      try {
        await tasksAPI.deleteComment(task.id, message.id);
        onUpdateTask({
          ...task,
          comments: (task.comments || []).map((item) =>
            item.id === message.id
              ? { ...item, text: "", file: undefined, isDeleted: true }
              : item,
          ),
        });
      } catch (error) {
        void appAlert(
          error instanceof Error
            ? error.message
            : "Mesaj silinmədi.",
        );
      }
    };

  const handleCancelEdit =
    () => {
      setEditingMsgId(
        null,
      );

      setCommentText(
        "",
      );
    };

  /* =========================================================
     MESAJ FAYLI
     ========================================================= */

  const handleMsgFileAdd =
    async (
      e: React.ChangeEvent<HTMLInputElement>,
    ) => {
      const file =
        e.target.files?.[0];

      if (!file)
        return;

      if (
        file.size >
        5 * 1024 * 1024
      ) {
        void appAlert(
          "Fayl 5MB-dan böyükdür",
        );
        return;
      }

      try {
        const base64 =
          await new Promise<string>(
            (
              resolve,
              reject,
            ) => {
              const reader =
                new FileReader();

              reader.onload =
                () =>
                  resolve(
                    reader.result as string,
                  );

              reader.onerror =
                () =>
                  reject(
                    new Error(
                      "Faylı oxumaq mümkün olmadı.",
                    ),
                  );

              reader.readAsDataURL(
                file,
              );
            },
          );

        const fallback:
          TaskComment = {
            id:
              Date.now().toString(),
            authorLogin:
              currentUser.login,
            authorName:
              currentUser.fullName,
            text:
              `📎 ${file.name}`,
            createdAt:
              new Date().toLocaleString(
                "az-AZ",
              ),
            file:
              {
                name:
                  file.name,
                size:
                  file.size,
                type:
                  file.type,
                base64,
              },
          };

        const result =
          await tasksAPI.addComment(
            task.id,
            fallback.text,
            {
              fileName:
                file.name,
              fileSize:
                file.size,
              contentType:
                file.type ||
                "application/octet-stream",
              base64Data:
                base64,
            },
            replyingTo?.id,
          );

        const savedMessage =
          mapCommentToMessage(
            result,
            fallback,
          );

        onUpdateTask({
          ...task,
          comments:
            [
              ...(task.comments ||
                []),
              savedMessage,
            ],
          hasNewMessage:
            true,
          unreadByLogins:
            [
              task.creatorLogin,
              ...people.map(
                (s) =>
                  s.login,
              ),
            ].filter(
              (login) =>
                login !==
                currentUser.login,
            ),
        });
        setReplyingTo(null);
      } catch (
        error
      ) {
        void appAlert(
          error instanceof Error
            ? error.message
            : "Fayl göndərilmədi.",
        );
      } finally {
        e.target.value =
          "";
      }
    };

  /* =========================================================
     ALT TAPŞIRIQ ƏLAVƏ ET
     ========================================================= */

  const handleAddSubTask =
    async (
      e: React.KeyboardEvent<HTMLInputElement>,
    ) => {
      if (
        e.key ===
          "Enter" &&
        newSubTaskTitle.trim()
      ) {
        try {
          const result =
            await tasksAPI.addSubTask(
              task.id,
              newSubTaskTitle.trim(),
            );

          const newSub:
            SubTask = {
              id:
                result.id ||
                result.Id,
              title:
                result.title ||
                result.Title,
              isCompleted:
                false,
            };

          onUpdateTask({
            ...task,
            subTasks:
              [
                ...subs,
                newSub,
              ],
          });

          setNewSubTaskTitle(
            "",
          );
        } catch (
          error
        ) {
          void appAlert(
            error instanceof Error
              ? error.message
              : "Alt tapşırıq əlavə edilmədi.",
          );
        }
      }
    };

  /* =========================================================
     ALT TAPŞIRIQ PERMISSION
     ========================================================= */

  const canSubmitSubTask = (sub: SubTask) =>
    !isOwner &&
    isMySubTask(sub) &&
    people.some(
      (person) =>
        person.login === currentUser.login &&
        !(person as any).isInformational,
    ) &&
    !sub.isCompleted &&
    sub.approvalStatus !== "AwaitingApproval" &&
    sub.approvalStatus !== "Approved";

  const canWithdrawSubTask = (sub: SubTask) =>
    !isOwner &&
    isMySubTask(sub) &&
    people.some(
      (person) =>
        person.login === currentUser.login &&
        !(person as any).isInformational,
    ) &&
    Boolean(
      currentUser.id &&
        sub.submittedById &&
        sub.submittedById.toLowerCase() === currentUser.id.toLowerCase(),
    ) &&
    !sub.isCompleted &&
    sub.approvalStatus === "AwaitingApproval";

  const canReviewSubTask = (sub: SubTask) =>
    isOwner &&
    sub.approvalStatus === "AwaitingApproval" &&
    (!sub.reviewerId ||
      !currentUser.id ||
      sub.reviewerId === currentUser.id);

  // Yaradan alt tapşırığı icraçının təsdiqə göndərməsini gözləmədən də
  // birbaşa təsdiqləyə bilir (düzəlişə qaytarma yalnız göndərilmişə olur).
  const canDirectApproveSubTask = (sub: SubTask) =>
    isOwner &&
    !sub.isCompleted &&
    sub.approvalStatus !== "AwaitingApproval" &&
    sub.approvalStatus !== "Approved" &&
    (!sub.reviewerId ||
      !currentUser.id ||
      sub.reviewerId === currentUser.id);

  // Yaradan təsdiqlədiyi alt tapşırığın təsdiqini geri götürə bilər.
  const canWithdrawApprovedSubTask = (sub: SubTask) =>
    isOwner &&
    sub.approvalStatus === "Approved" &&
    (!sub.reviewerId ||
      !currentUser.id ||
      sub.reviewerId === currentUser.id);

  // Sol dairə: icraçı klikləyib təhvil verir (başlıq xətt çəkilir, təsdiq
  // gözləyir; yenidən klikləyib geri götürə bilər), verən klikləyib
  // təsdiqləyir — alt tapşırıq tamamlanmışlara düşür (təsdiqlənmisi də
  // geri götürə bilər). Sağdakı ✓/✗ düymələri yoxdur.
  const renderSubTaskCheck = (sub: SubTask) => {
    const canSubmit = canSubmitSubTask(sub);
    const canWithdrawSubmission = canWithdrawSubTask(sub);
    const canApprove =
      canDirectApproveSubTask(sub) || canReviewSubTask(sub);
    const canWithdrawApproved = canWithdrawApprovedSubTask(sub);
    const canToggle =
      canSubmit ||
      canWithdrawSubmission ||
      canApprove ||
      canWithdrawApproved;
    return (
      <div
        className={`tsp-sub-check${canToggle ? "" : " disabled"}${
          canToggle &&
          !sub.isCompleted &&
          !(sub.approvalStatus === "AwaitingApproval" && isMySubTask(sub))
            ? " hover-check"
            : ""
        }`}
        title={
          canWithdrawApproved
            ? "Təsdiqi geri götür"
            : canWithdrawSubmission
              ? "Təsdiqə göndərməni geri götür"
              : canSubmit
                ? "Təsdiqə göndər"
                : canApprove
                  ? "Təsdiqlə"
                  : undefined
        }
        onClick={
          canToggle
            ? () => {
                if (canWithdrawApproved) {
                  void handleReviewSubTask(sub.id, false);
                } else if (canWithdrawSubmission) {
                  void handleWithdrawSubTaskSubmission(sub.id);
                } else if (canSubmit) {
                  void toggleSubTask(sub.id);
                } else {
                  void handleReviewSubTask(sub.id, true);
                }
              }
            : undefined
        }
      >
        {sub.isCompleted ? (
          <FaCheckCircle className="tsp-sub-check-icon done" />
        ) : sub.approvalStatus === "AwaitingApproval" &&
          isMySubTask(sub) ? (
          <FaCheckCircle className="tsp-sub-check-icon submitted" />
        ) : (
          <FaRegCircle className="tsp-sub-check-icon" />
        )}
      </div>
    );
  };

  const renderRoutingHistory = () => {
    // Split/narrow view: routing history takes up vertical space that's better
    // used for the task content; hide it when the sidebar is collapsed.
    if (sidebarCollapsed) return null;

    const history = task.routingHistory?.length
      ? task.routingHistory
      : people.length > 0
        ? [{
            fromUserId: "creator",
            fromName: task.creatorName,
            fromLogin: task.creatorLogin,
            assignedAt: "",
            recipients: people.map((person) => ({
              userId: person.id || person.login,
              fullName: person.fullName,
              login: person.login,
              position: person.position,
              rank: person.rank,
              rankHierarchyOrder: (
                person as { rankHierarchyOrder?: number }
              ).rankHierarchyOrder,
              isInformationOnly: Boolean(person.isInformational),
            })),
          }]
        : [];
    if (history.length === 0) return null;

    return (
      <div className="tsp-section">
        <div className="tsp-section-header">
          <span>Yönləndirmə tarixçəsi</span>
        </div>
        <div className="tsp-routing-list">
          {/* Addımlar xronoloji: yuxarıdan aşağıya zəncir (rütbə azalan) */}
          {history.map((step, index) => {
            const assignedAtLabel = formatApiDateTime(step.assignedAt);

            return (
              <div
                className="tsp-routing-step"
                key={`${step.fromUserId}-${step.assignedAt}-${index}`}
              >
                <div className="tsp-routing-step-header">
                  <div className="tsp-routing-actor">
                    <strong>
                      {step.fromName || step.fromLogin || "Naməlum göndərən"}
                      {step.fromRank ? ` (${step.fromRank})` : ""}
                    </strong>
                  </div>
                  {assignedAtLabel && (
                    <span className="tsp-routing-date">
                      {assignedAtLabel}
                    </span>
                  )}
                </div>
                <div className="tsp-routing-recipients">
                  <FaArrowRight className="tsp-routing-arrow" aria-hidden="true" />
                  {[...step.recipients]
                    .sort((ra, rb) => {
                      const oa =
                        ra.rankHierarchyOrder ??
                        candidateUsers.find(
                          (u) => u.login === ra.login,
                        )?.rankHierarchyOrder ??
                        -1;
                      const ob =
                        rb.rankHierarchyOrder ??
                        candidateUsers.find(
                          (u) => u.login === rb.login,
                        )?.rankHierarchyOrder ??
                        -1;
                      return (
                        ob - oa ||
                        ra.fullName.localeCompare(rb.fullName, "az-AZ")
                      );
                    })
                    .map((recipient) => (
                    <span
                      className={`tsp-routing-recipient${
                        recipient.isInformationOnly ? " information" : ""
                      }`}
                      key={`${recipient.userId}-${recipient.isInformationOnly}`}
                      title={recipient.login}
                    >
                      <span>
                        {recipient.isInformationOnly
                          ? "Məlumat üçün"
                          : "İcraçı"}
                        : {recipient.fullName}
                        {recipient.rank ? ` (${recipient.rank})` : ""}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  /* Alt tapşırığı genişləndirmək = icraçı onu açdı: paneldəki qırmızı
     snapshot vurğusu sönür (Dashboard/backend açılışda artıq təmizlənib). */
  const toggleSubExpanded = (sub: SubTask) => {
    const next = expandedSubId === sub.id ? null : sub.id;
    setExpandedSubId(next);

    if (next !== sub.id) return;

    if (initialUnseenSubIds.has(sub.id)) {
      setClearedUnseenSubIds((prev) => new Set(prev).add(sub.id));
    }

    // Panel açıq olanda sonradan təyin olunmuş subtasklar üçün də
    const unread = Array.isArray(sub.unreadByLogins)
      ? sub.unreadByLogins
      : [];
    if (unread.includes(currentUser.login)) {
      tasksAPI.markSubTaskAsRead(task.id, sub.id).catch(() => {});
    }
  };

  /* =========================================================
     ALT TAPŞIRIQ SƏTRİ (bütün qollar üçün ortaq)
     variant: "simple" — yalnız oxu görünüşü; "executor" — icraçı
     nişanı (təyin olunmayıb) + təsdiq düymələri; "full" — redaktə,
     icraçı seçimi, silmə + təsdiq düymələri.
     ========================================================= */
  const renderSubTaskItem = (
    sub: SubTask,
    variant: "simple" | "executor" | "full",
  ) => {
    const mine =
      variant === "executor" ? isMySubTask(sub) : false;
    const hasAssignee = !!(
      sub.assigneeId ||
      sub.assigneeLogin ||
      sub.assigneeName
    );
    const unseen =
      initialUnseenSubIds.has(sub.id) &&
      !clearedUnseenSubIds.has(sub.id);

    return (
      <div
        key={sub.id}
        className={`tsp-sub-item${sub.isCompleted ? " done" : ""}${
          variant === "executor"
            ? mine
              ? " mine"
              : hasAssignee
                ? " not-mine"
                : " unassigned"
            : ""
        }${expandedSubId === sub.id ? " expanded" : ""}${
          unseen ? " unseen" : ""
        }`}
      >
        {renderSubTaskCheck(sub)}

        {sub.isCompleted && sub.completedByName && (
          <span className="tsp-sub-completed-by">
            {sub.completedByName}
          </span>
        )}

        {variant === "full" ? (
          <div className="tsp-sub-title-group">
            {editingSubTaskId === sub.id ? (
              <textarea
                className="tsp-sub-edit-input tsp-sub-edit-textarea"
                value={editingSubTaskTitle}
                onChange={(e) => setEditingSubTaskTitle(e.target.value)}
                onBlur={saveSubTaskTitle}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    saveSubTaskTitle();
                  }
                  if (e.key === "Escape") {
                    setEditingSubTaskId(null);
                    setEditingSubTaskTitle("");
                  }
                }}
                autoFocus
                rows={1}
                ref={(el) => {
                  if (!el) return;
                  el.style.height = "auto";
                  el.style.height = `${el.scrollHeight}px`;
                }}
              />
            ) : (
              <span title={sub.title} className={`tsp-sub-ad${sub.isCompleted ? " done" : ""}${sub.approvalStatus === "AwaitingApproval" ? " submitted" : ""}${expandedSubId === sub.id ? " expanded" : ""}`} onClick={(e) => { e.stopPropagation(); toggleSubExpanded(sub); }}>
                {sub.title}
              </span>
            )}
          </div>
        ) : (
          <span title={sub.title} className={`tsp-sub-ad${sub.isCompleted ? " done" : ""}${sub.approvalStatus === "AwaitingApproval" ? " submitted" : ""}${expandedSubId === sub.id ? " expanded" : ""}`} onClick={(e) => { e.stopPropagation(); toggleSubExpanded(sub); }}>
            {sub.title}
          </span>
        )}

        {variant !== "simple" && (
          <div className="tsp-sub-controls">
            {variant === "executor" && !mine && !hasAssignee && (
              <span className="tsp-sub-owner-badge unassigned">
                İcraçı təyin edilməyib
              </span>
            )}

        {variant === "full" &&
          isOwner &&
          editingSubTaskId !== sub.id && (
            <FaPencilAlt
              className="tsp-sub-edit"
              onClick={() => startEditingSubTask(sub)}
            />
          )}

        {variant === "full" &&
          (isOwner ? (
            <details
              className="tsp-sub-assignee-dropdown"
              open={openSubAssigneeDropdownId === sub.id}
            >
              <summary
                className={`tsp-sub-assignee${getSubTaskAssignees(sub).length ? " has-assignee" : ""}`}
                title={getSubTaskAssignees(sub).map(a => a.name).join(", ") || "İcraçı seç"}
                onClick={(e) => {
                  // Native details toggle-u əvəzinə state ilə idarə olunur
                  e.preventDefault();
                  setOpenSubAssigneeDropdownId((previous) =>
                    previous === sub.id ? null : sub.id,
                  );
                }}
              >
                {getSubTaskAssignees(sub).length
                  ? `${getSubTaskAssignees(sub).length} icraçı`
                  : "İcraçı seç"}
              </summary>
              <div className="tsp-sub-assignee-options">
                {people
                  .filter(person => person.id && !person.isInformational)
                  .map((person) => {
                    const selected = getSubTaskAssigneeIds(sub)
                      .includes(person.id!);
                    return (
                      <label
                        key={person.id}
                        className="tsp-sub-assignee-option"
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={(e) => {
                            const ids = getSubTaskAssigneeIds(sub);
                            setSubTaskAssigneeSelection(previous => ({
                              ...previous,
                              [sub.id]: e.target.checked
                                ? [...ids, person.id!]
                                : ids.filter(id => id !== person.id),
                            }));
                          }}
                        />
                        <span>{person.fullName}</span>
                      </label>
                    );
                  })}
                <button
                  type="button"
                  className={`tsp-sub-assignee-save${
                    savingSubAssigneeId === sub.id ? " saving" : ""
                  }${savedSubAssigneeId === sub.id ? " done" : ""}`}
                  disabled={savingSubAssigneeId === sub.id}
                  onClick={async () => {
                    setSavingSubAssigneeId(sub.id);
                    let succeeded = false;
                    try {
                      const result = await assignSubTask(
                        sub.id,
                        getSubTaskAssigneeIds(sub),
                      );
                      succeeded = result !== false;
                    } finally {
                      setSavingSubAssigneeId(null);
                    }
                    if (succeeded) {
                      // Uğur geribildirimi: düymə qısa müddət yaşıl "Saxlanıldı ✓" olur
                      setSavedSubAssigneeId(sub.id);
                      await new Promise((resolve) =>
                        setTimeout(resolve, 700),
                      );
                      setSavedSubAssigneeId(null);
                    }
                    // "Yadda saxla" klikindən sonra seçim popup-ı hər halda
                    // avtomatik bağlanır (seçim vəziyyəti saxlanılır —
                    // popup yenidən açılsa seçimlər yerində olacaq).
                    setOpenSubAssigneeDropdownId(null);
                  }}
                >
                  {savingSubAssigneeId === sub.id
                    ? "Yadda saxlanır…"
                    : savedSubAssigneeId === sub.id
                      ? "Saxlanıldı ✓"
                      : "Yadda saxla"}
                </button>
              </div>
            </details>
          ) : null)}

            {variant === "full" && (
              <FaTimes
                className="tsp-sub-del"
                onClick={() => deleteSubTask(sub.id)}
              />
            )}
          </div>
        )}
      </div>
    );
  };

  /* İcra olunmuş alt tapşırıqlar ayrıca açılıb-bağlanan bölmədədir —
     əsas tapşırıqlardakı "Tamamlanmış" bölməsi ilə eyni məntiq. */
  const renderCompletedSubTasks = (
    variant: "simple" | "executor" | "full",
  ) =>
    completedSubs.length === 0 ? null : (
      <div className="tsp-sub-completed">
        <div
          className="tsp-sub-completed-toggle"
          onClick={() => setCompletedSubsOpen((prev) => !prev)}
        >
          <span className="tsp-sub-completed-arrow">
            {completedSubsOpen ? "▼" : "▶"}
          </span>
          <span>Tamamlanmış</span>
          <span className="tsp-sub-completed-badge">
            {completedSubs.length}
          </span>
        </div>
        {completedSubsOpen && (
          <div className="tsp-sub-list">
            {completedSubs.map((sub) => renderSubTaskItem(sub, variant))}
          </div>
        )}
      </div>
    );

  /* İcraçı alt tapşırığı təsdiqə göndərir. */

  const toggleSubTask =
    async (
      subId: string,
    ) => {
      const subTask =
        subs.find(
          (s) =>
            s.id ===
            subId,
        );

      if (
        !subTask ||
        !canSubmitSubTask(
          subTask,
        )
      ) {
        return;
      }

      try {
        const result =
          await tasksAPI.submitSubTask(
            task.id,
            subId,
          );

        const approvalStatus =
          result.approvalStatus ||
          result.ApprovalStatus ||
          "AwaitingApproval";

        const updatedSubs =
          subs.map(
            (s) => {
              if (
                s.id !==
                subId
              ) {
                return s;
              }

              return {
                ...s,
                approvalStatus,
                reviewerId:
                  result.reviewerId ||
                  result.ReviewerId ||
                  s.reviewerId,
                submittedById:
                  result.submittedById ||
                  result.SubmittedById ||
                  currentUser.id,
                submittedAt:
                  result.submittedAt ||
                  result.SubmittedAt ||
                  new Date().toISOString(),
                unreadByLogins: (s.unreadByLogins ?? []).filter(
                  (login: string) =>
                    login !== currentUser.login,
                ),
              };
            },
          );

        setClearedUnseenSubIds((prev) => new Set(prev).add(subId));

        const updatedTask:
          NewTask = {
            ...task,
            subTasks:
              updatedSubs,
          };

        /*
         * Dashboard-a dərhal yeni task state göndərilir.
         * Dashboard bunu öz state-də saxlayır və API-yə yazır.
         */
        onUpdateTask(
          updatedTask,
        );
      } catch (
        error
      ) {
        void appAlert(
          error instanceof Error
            ? error.message
            : "Alt tapşırıq yenilənmədi.",
        );
      }
    };

  const handleWithdrawSubTaskSubmission = async (subId: string) => {
    const subTask = subs.find((item) => item.id === subId);
    if (!subTask || !canWithdrawSubTask(subTask)) return;

    try {
      const result = await tasksAPI.withdrawSubTaskSubmission(
        task.id,
        subId,
      );
      const updatedSubs = subs.map((item) =>
        item.id === subId
          ? {
              ...item,
              isCompleted:
                result.isCompleted ??
                result.IsCompleted ??
                false,
              approvalStatus:
                result.approvalStatus ||
                result.ApprovalStatus ||
                "NotSubmitted",
              reviewerId:
                result.reviewerId ||
                result.ReviewerId ||
                undefined,
              submittedById:
                result.submittedById ||
                result.SubmittedById ||
                undefined,
              submittedAt:
                result.submittedAt ||
                result.SubmittedAt ||
                undefined,
              reviewedById:
                result.reviewedById ||
                result.ReviewedById ||
                undefined,
              reviewedAt:
                result.reviewedAt ||
                result.ReviewedAt ||
                undefined,
              completedById:
                result.completedById ||
                result.CompletedById ||
                undefined,
              completedByName:
                result.completedByName ||
                result.CompletedByName ||
                undefined,
              completedByLogin:
                result.completedByLogin ||
                result.CompletedByLogin ||
                undefined,
            }
          : item,
      );

      onUpdateTask({
        ...task,
        subTasks: updatedSubs,
      });
    } catch (error) {
      void appAlert(
        error instanceof Error
          ? error.message
          : "Təsdiqə göndərilmə geri götürülmədi.",
      );
    }
  };

  const handleReviewSubTask = async (
    subId: string,
    approve: boolean,
  ) => {
    const subTask = subs.find((item) => item.id === subId);
    if (!subTask || (!canReviewSubTask(subTask) && !canDirectApproveSubTask(subTask) && !canWithdrawApprovedSubTask(subTask))) return;

    try {
      const result = await tasksAPI.reviewSubTask(
        task.id,
        subId,
        approve,
      );
      const updatedSubs = subs.map((item) =>
        item.id === subId
          ? {
              ...item,
              isCompleted:
                result.isCompleted ??
                result.IsCompleted ??
                approve,
              approvalStatus:
                result.approvalStatus ||
                result.ApprovalStatus ||
                (approve ? "Approved" : "Returned"),
              reviewerId:
                result.reviewerId ||
                result.ReviewerId ||
                item.reviewerId,
              submittedById:
                result.submittedById ||
                result.SubmittedById ||
                undefined,
              submittedAt:
                result.submittedAt ||
                result.SubmittedAt ||
                undefined,
              reviewedById:
                result.reviewedById ||
                result.ReviewedById ||
                currentUser.id,
              reviewedAt:
                result.reviewedAt ||
                result.ReviewedAt ||
                new Date().toISOString(),
              completedById:
                result.completedById ||
                result.CompletedById ||
                undefined,
              completedByName:
                result.completedByName ||
                result.CompletedByName ||
                undefined,
              completedByLogin:
                result.completedByLogin ||
                result.CompletedByLogin ||
                undefined,
            }
          : item,
      );
      onUpdateTask({
        ...task,
        subTasks: updatedSubs,
      });
    } catch (error) {
      void appAlert(
        error instanceof Error
          ? error.message
          : "Alt tapşırığa baxılmadı.",
      );
    }
  };

  /* =========================================================
     ALT TAPŞIRIQ SİL
     ========================================================= */

  const deleteSubTask =
    async (
      subId: string,
    ) => {
      try {
        await tasksAPI.deleteSubTask(
          task.id,
          subId,
        );

        onUpdateTask({
          ...task,
          subTasks:
            subs.filter(
              (s) =>
                s.id !==
                subId,
            ),
        });
      } catch (
        error
      ) {
        void appAlert(
          error instanceof Error
            ? error.message
            : "Alt tapşırıq silinmədi.",
        );
      }
    };

  /* =========================================================
     ALT TAPŞIRIQ İCRAÇISI
     ========================================================= */

  const assignSubTask =
    async (
      subId: string,
      assigneeIds: string[],
    ) => {
      if (!isOwner)
        return;

      try {
        await tasksAPI.assignSubTask(
          task.id,
          subId,
          assigneeIds,
        );
        setSubTaskAssigneeSelection(previous => ({
          ...previous,
          [subId]: assigneeIds,
        }));

        const selectedAssignees =
          assigneeIds
            .map((id) =>
              people.find((person) => person.id === id),
            )
            .filter((person): person is AssigneeStatus & { id: string } =>
              Boolean(person?.id),
            );

        onUpdateTask({
          ...task,

          subTasks:
            subs.map(
              (s) =>
                s.id ===
                subId
                  ? {
                      ...s,

                      assignees:
                        selectedAssignees.map((person) => ({
                          id: person.id,
                          name: person.fullName,
                          login: person.login,
                        })),

                      assigneeId:
                        selectedAssignees[0]?.id ||
                        undefined,

                      assigneeName:
                        selectedAssignees
                          .map((person) => person.fullName)
                          .join(", ") ||
                        undefined,

                      assigneeLogin:
                        selectedAssignees[0]?.login ||
                        undefined,
                    }
                  : s,
            ),
        });
      } catch (
        error
      ) {
        void appAlert(
          error instanceof Error
            ? error.message
            : "Alt tapşırıq icraçısı təyin edilmədi.",
        );
        return false;
      }
    };

  /* =========================================================
     ALT TAPŞIRIQ REDAKTƏ
     ========================================================= */

  const startEditingSubTask =
    (sub: SubTask) => {
      if (!isOwner)
        return;

      setEditingSubTaskId(
        sub.id,
      );

      setEditingSubTaskTitle(
        sub.title,
      );
    };

  const saveSubTaskTitle =
    async () => {
      if (
        !editingSubTaskId ||
        !isOwner
      ) {
        return;
      }

      const title =
        editingSubTaskTitle.trim();

      if (!title) {
        setEditingSubTaskId(
          null,
        );

        setEditingSubTaskTitle(
          "",
        );

        return;
      }

      try {
        const result =
          await tasksAPI.updateSubTask(
            task.id,
            editingSubTaskId,
            title,
          );

        const updatedTitle =
          result.title ||
          result.Title ||
          title;

        onUpdateTask({
          ...task,

          subTasks:
            subs.map(
              (s) =>
                s.id ===
                editingSubTaskId
                  ? {
                      ...s,
                      title:
                        updatedTitle,
                    }
                  : s,
            ),
        });
      } catch (
        error
      ) {
        void appAlert(
          error instanceof Error
            ? error.message
            : "Alt tapşırıq dəyişdirilmədi.",
        );
      } finally {
        setEditingSubTaskId(
          null,
        );

        setEditingSubTaskTitle(
          "",
        );
      }
    };

  /* =========================================================
     TASK SİL
     ========================================================= */

  const handleDelete =
    async () => {
      if (!(await appConfirm("Bu tapşırığı silmək istəyirsiniz?"))) return;

      onDeleteTask(task.id);
      requestClose();
    };

  /* =========================================================
     FILE SIZE
     ========================================================= */

  const formatFileSize =
    (
      bytes: number,
    ): string => {
      if (
        bytes <
        1024
      )
        return (
          bytes +
          " B"
        );

      if (
        bytes <
        1024 *
          1024
      )
        return (
          (
            bytes /
            1024
          ).toFixed(
            1,
          ) +
          " KB"
        );

      return (
        (
          bytes /
          (1024 *
            1024)
        ).toFixed(
          1,
        ) +
        " MB"
      );
    };

  /* =========================================================
     BÖLMƏ ADI
     ========================================================= */

  const getDepartmentName =
    (
      departmentId?: string,
    ) =>
      !departmentId
        ? ""
        : (
            departments.find(
              (b) =>
                b.id ===
                departmentId,
            )?.name ??
            ""
          );

  // ==========================================================
  // YALNIZ OXUMA MESAJLAR
  // ==========================================================

  const renderReadonlyMessages =
    () => (
      <div className="tsp-col-right">
        <div className="tsp-col-header">
          💬 Mesajlar
        </div>

        <div className="tsp-col-messages">
          {!task.comments ||
          task.comments.length ===
            0 ? (
            <p className="tsp-empty">
              TaskComment yoxdur
            </p>
          ) : (
            task.comments.map(
              (m) => (
                <div
                  key={m.id}
                  className={`tsp-msg${
                    m.authorLogin ===
                    currentUser.login
                      ? " mine"
                      : " other"
                  }`}
                >
                  <span className="tsp-msg-ad">
                    {m.authorName}
                  </span>

                  {!m.isDeleted && m.replyToCommentId && (
                    <div className="tsp-msg-reply-quote">
                      <span className="tsp-msg-reply-author">
                        {m.replyToAuthorName || "Cavab verilən mesaj"}
                      </span>
                      <span className="tsp-msg-reply-text">
                        {m.replyToText || "Mesaj mətni yoxdur"}
                      </span>
                    </div>
                  )}

                  {m.isDeleted ? (
                    <span className="tsp-msg-deleted">
                      Bu mesaj silinib
                    </span>
                  ) : m.file ? (
                    <a
                      className="tsp-msg-fayl"
                      href={
                        m.file.base64
                      }
                      download={
                        m.file.name
                      }
                      onClick={(
                        e,
                      ) =>
                        e.stopPropagation()
                      }
                    >
                      📎{" "}
                      {
                        m.file
                          .name
                      }

                      <span className="tsp-msg-fayl-size">
                        (
                        {formatFileSize(
                          m.file
                            .size,
                        )}
                        )
                      </span>
                    </a>
                  ) : (
                    <span className="tsp-msg-metn">
                      {
                        m.text
                      }
                    </span>
                  )}

                  <div className="tsp-msg-actions">
                    {m.authorLogin === currentUser.login &&
                      m.readBy &&
                      m.readBy.length > 0 && (
                        <span
                          className="tsp-msg-read-status"
                          title={m.readBy.join(", ")}
                        >
                          <FaCheckDouble /> Oxundu
                        </span>
                      )}
                    <span className="tsp-msg-tarix">
                      {m.createdAt}
                    </span>
                  </div>
                </div>
              ),
            )
          )}

          <div
            ref={
              messagesEndRef
            }
          />
        </div>
      </div>
    );

  // ==========================================================
  // YAZILA BİLƏN MESAJLAR
  // ==========================================================

  const renderMessages =
    () => (
      <div className="tsp-col-right">

        <div className="tsp-col-header">
          💬 Mesajlar
        </div>

        <div className="tsp-col-messages">

          {!task.comments ||
          task.comments.length ===
            0 ? (
            <p className="tsp-empty">
              Hələ mesaj yoxdur
            </p>
          ) : (
            task.comments.map(
              (m) => (
                <div
                  key={m.id}
                  className={`tsp-msg${
                    m.authorLogin ===
                    currentUser.login
                      ? " mine"
                      : " other"
                  }`}
                >

                  <span className="tsp-msg-ad">
                    {m.authorName}
                  </span>

                  {!m.isDeleted && m.replyToCommentId && (
                    <div className="tsp-msg-reply-quote">
                      <span className="tsp-msg-reply-author">
                        {m.replyToAuthorName || "Cavab verilən mesaj"}
                      </span>
                      <span className="tsp-msg-reply-text">
                        {m.replyToText || "Mesaj mətni yoxdur"}
                      </span>
                    </div>
                  )}

                  {m.isDeleted ? (
                    <span className="tsp-msg-deleted">
                      Bu mesaj silinib
                    </span>
                  ) : m.file ? (
                    <a
                      className="tsp-msg-fayl"
                      href={
                        m.file.base64
                      }
                      download={
                        m.file.name
                      }
                      onClick={(
                        e,
                      ) =>
                        e.stopPropagation()
                      }
                    >
                      📎{" "}
                      {
                        m.file
                          .name
                      }

                      <span className="tsp-msg-fayl-size">
                        (
                        {formatFileSize(
                          m.file
                            .size,
                        )}
                        )
                      </span>
                    </a>
                  ) : (
                    <div className="tsp-msg-metn-row">

                      <span className="tsp-msg-metn">
                        {m.text}

                        {(m as any)
                          .isEdited && (
                          <span className="tsp-msg-redakte">
                            {" "}
                            ✎
                          </span>
                        )}
                      </span>

                      {m.authorLogin ===
                        currentUser.login && !m.isDeleted && (
                        <button
                          className="tsp-msg-edit-btn"
                          onClick={() =>
                            handleStartEdit(
                              m,
                            )
                          }
                          title="Redaktə et"
                        >
                          <FaPencilAlt />
                        </button>
                      )}

                    </div>
                  )}

                  <div className="tsp-msg-actions">
                    {m.authorLogin === currentUser.login &&
                      m.readBy &&
                      m.readBy.length > 0 && (
                        <span
                          className="tsp-msg-read-status"
                          title={m.readBy.join(", ")}
                        >
                          <FaCheckDouble /> Oxundu
                        </span>
                      )}
                    <span className="tsp-msg-tarix">
                      {m.createdAt}
                    </span>
                    {!m.isDeleted && (
                      <button
                        type="button"
                        className="tsp-msg-reply-btn"
                        onClick={() => handleReplyToMessage(m)}
                        title="Cavablandır"
                        aria-label="Mesaja cavab yaz"
                      >
                        <FaReply />
                      </button>
                    )}
                    {m.authorLogin === currentUser.login && !m.isDeleted && (
                      <button
                        type="button"
                        className="tsp-msg-delete-btn"
                        onClick={() => handleDeleteMessage(m)}
                        title="Mesajı sil"
                        aria-label="Mesajı sil"
                      >
                        <FaTrash />
                      </button>
                    )}
                  </div>

                </div>
              ),
            )
          )}

          <div
            ref={
              messagesEndRef
            }
          />

        </div>

        <div
          className={`tsp-col-msg-input${
            editingMsgId
              ? " editing"
              : replyingTo
                ? " replying"
                : ""
          }`}
        >

          {editingMsgId && (
            <div className="tsp-msg-edit-indicator">

              <span>
                ✎ Redaktə rejimi
              </span>

              <button
                onClick={
                  handleCancelEdit
                }
              >
                <FaTimes />
              </button>

            </div>
          )}

          {replyingTo && (
            <div className="tsp-msg-reply-indicator">
              <div className="tsp-msg-reply-preview">
                <span>Cavab: {replyingTo.authorName}</span>
                <span>{replyingTo.text || replyingTo.file?.name || "Fayl"}</span>
              </div>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                title="Cavabı ləğv et"
                aria-label="Cavabı ləğv et"
              >
                <FaTimes />
              </button>
            </div>
          )}

          <div className="tsp-col-msg-input-row">

            <input
              ref={
                msgInputRef
              }
              type="text"
              placeholder={
                editingMsgId
                  ? "Mesajı düzəldin..."
                  : "Mesaj yazın..."
              }
              value={
                commentText
              }
              onChange={(e) =>
                setCommentText(
                  e.target
                    .value,
                )
              }
              onKeyDown={(e) => {
                if (
                  e.key ===
                  "Enter"
                ) {
                  handleSendMessage();
                }

                if (
                  e.key ===
                    "Escape" &&
                  editingMsgId
                ) {
                  handleCancelEdit();
                }
              }}
            />

            {!editingMsgId && (
              <>
                <button
                  className="tsp-msg-attach"
                  onClick={() =>
                    msgFileInputRef.current?.click()
                  }
                  title="Fayl göndər"
                >
                  <FaPaperclip />
                </button>

                <input
                  ref={
                    msgFileInputRef
                  }
                  type="file"
                  style={{
                    display:
                      "none",
                  }}
                  onChange={
                    handleMsgFileAdd
                  }
                />
              </>
            )}

            <button
              className="tsp-msg-send-btn"
              onClick={
                handleSendMessage
              }
            >
              <FaPaperPlane />
            </button>

          </div>
        </div>
      </div>
    );

  // ==========================================================
  // İCRA MODAL
  // ==========================================================

  const renderExecutionModal =
    () => {
      if (
        !isExecutionModalOpen
      )
        return null;

      const isInProgress =
        executionModalMode ===
        "tamamla";

      return (
        <div
          className="tsp-icra-modal-overlay"
          onClick={() =>
            setIsExecutionModalOpen(
              false,
            )
          }
        >
          <div
            className="tsp-icra-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="tsp-icra-modal-header">

              {isInProgress ? (
                <FaCheckDouble className="tsp-icra-modal-icon tamamla" />
              ) : (
                <FaCheckCircle className="tsp-icra-modal-icon icra" />
              )}

              <h3>
                {isInProgress
                  ? "Tapşırığı tamamla"
                  : "İcraya götür"}
              </h3>

            </div>

            <p className="tsp-icra-modal-metn">
              {isInProgress
                ? "Tapşırığı tamamladığınızı təsdiqləyirsiniz?"
                : "Tapşırığı icraya götürdüyünüzü təsdiqləyirsiniz?"}
            </p>

            {isInProgress && (
              <div className="tsp-icra-modal-fayl">

                <div className="tsp-icra-modal-fayl-label">
                  <FaPaperclip /> Sənəd əlavə et{" "}
                  <span className="tsp-icra-optional">
                    (istəyə görə)
                  </span>
                </div>

                {executionFile ? (
                  <div className="tsp-icra-fayl-item">

                    <span>
                      📎{" "}
                      {
                        executionFile.name
                      }
                    </span>

                    <span className="tsp-icra-fayl-size">
                      {formatFileSize(
                        executionFile.size,
                      )}
                    </span>

                    <button
                      onClick={() =>
                        setExecutionFile(
                          null,
                        )
                      }
                    >
                      <FaTimes />
                    </button>

                  </div>
                ) : (
                  <button
                    className="tsp-icra-fayl-btn"
                    onClick={() =>
                      executionFileRef.current?.click()
                    }
                  >
                    <FaPaperclip /> Fayl seç
                  </button>
                )}

                <input
                  ref={
                    executionFileRef
                  }
                  type="file"
                  style={{
                    display:
                      "none",
                  }}
                  onChange={
                    handleExecutionFileSelect
                  }
                />

              </div>
            )}

            <div className="tsp-icra-modal-btns">

              <button
                className={`tsp-icra-modal-confirm ${
                  isInProgress
                    ? "tamamla"
                    : "icra"
                }`}
                onClick={
                  handleConfirmExecution
                }
              >
                {isInProgress ? (
                  <>
                    <FaCheckDouble /> Bəli
                  </>
                ) : (
                  <>Bəli</>
                )}
              </button>

              <button
                className="tsp-icra-modal-cancel"
                onClick={() => {
                  setIsExecutionModalOpen(
                    false,
                  );

                  setExecutionFile(
                    null,
                  );
                }}
              >
                Xeyir
              </button>

            </div>

          </div>
        </div>
      );
    };

  // ============================================================
  // 1. TAMAMLANMIŞ
  // ============================================================

  if (
    task.isCompleted
  ) {
    return (
      <div
        className={
          overlayClass
        }
        onClick={
          requestClose
        }
      >
        <div
          className="tsp-panel"
          onClick={(e) =>
            e.stopPropagation()
          }
        >

          <div className="tsp-header">

            <div className="tsp-header-left">

              <div className="tsp-checkbox">
                <FaCheckCircle className="tsp-check-icon done" />
              </div>

              <h3
                className={`tsp-name${taskTitleExpanded ? " expanded" : ""}`}
                title={task.title}
                onClick={() => setTaskTitleExpanded((prev) => !prev)}
                style={{
                  textDecoration:
                    "line-through",
                  opacity:
                    0.7,
                }}
              >
                {
                  task.title
                }
              </h3>

            </div>

            <div className="tsp-header-right">

              <button
                className="tsp-close"
                onClick={
                  requestClose
                }
              >
                <FaTimes />
              </button>

            </div>

          </div>

          <div className="tsp-columns">

            <div className="tsp-col-left">

              <div className="tsp-col-scroll">

                <div className="tsp-section">

                  <div className="tsp-section-header">
                    <span>
                      👤 İcraçılar (
                      {
                        people.length
                      }
                      )
                    </span>
                  </div>

                  {people.length >
                    0 && (
                    <div className="tsp-icracilar">

                      {people.map(
                        (s) => (
                          <div
                            key={
                              s.login
                            }
                            className={`tsp-icraci status-${
                              (s as any)
                                .status ||
                              "gozlenir"
                            }`}
                          >
                            <span className="tsp-icraci-ad">
                              {
                                s.fullName
                              }
                            </span>
                          </div>
                        ),
                      )}

                    </div>
                  )}

                </div>

                {renderRoutingHistory()}

                {task.deadline && (
                  <div className="tsp-section">

                    <div className="tsp-section-header">
                      <FaCalendarAlt className="tsp-section-icon" />

                      <span>
                        Son icra tarixi
                      </span>
                    </div>

                    <span className="tsp-date-text">
                      {
                        task.deadline
                      }
                      {recurrenceLabelAz(task.recurrence) ? ` • ${recurrenceLabelAz(task.recurrence)}` : ""}
                    </span>

                  </div>
                )}

                {(activeSubs.length > 0 ||
                  completedSubs.length > 0) && (
                  <div className="tsp-section">

                    {activeSubs.length > 0 && (
                      <>
                        <div className="tsp-section-header">
                          <span>
                            📋 Alt tapşırıqlar
                          </span>
                        </div>

                        <div className="tsp-sub-list">
                          {activeSubs.map((sub) => renderSubTaskItem(sub, "simple"))}
                        </div>
                      </>
                    )}

                    {renderCompletedSubTasks("simple")}

                  </div>
                )}

                {(task.files ||
                  []).length >
                  0 && (
                  <div className="tsp-section">

                    <div className="tsp-section-header">
                      <FaPaperclip className="tsp-section-icon" />

                      <span>
                        Fayllar
                      </span>
                    </div>

                    <div className="tsp-files">

                      {(
                        task.files ||
                        []
                      ).map(
                        (f, i) => (
                          <div
                            key={
                              i
                            }
                            className="tsp-file-item"
                          >

                            <a
                              href={
                                f.base64
                              }
                              download={
                                f.name
                              }
                              className="tsp-file-name"
                            >
                              📎{" "}
                              {
                                f.name
                              }
                            </a>

                            <span className="tsp-file-size">
                              {formatFileSize(
                                f.size,
                              )}
                            </span>

                          </div>
                        ),
                      )}

                    </div>

                  </div>
                )}

                <div className="tsp-section">
                  <textarea
                    className="tsp-qeyd"
                    placeholder={isOwner ? "Qeyd əlavə et..." : "Qeyd yoxdur"}
                    readOnly={!isOwner}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    onBlur={handleNoteSave}
                    onKeyDown={handleNoteKeyDown}
                    rows={2}
                  />
                </div>

                {task.completedAt && (
                  <div className="tsp-section">

                    <div className="tsp-section-header">
                      <span>
                        ✅ Tamamlanma tarixi
                      </span>
                    </div>

                    <span className="tsp-date-text">
                      {
                        task.completedAt
                      }
                    </span>

                  </div>
                )}

              </div>

            </div>

            {renderReadonlyMessages()}

          </div>

          <div className="tsp-footer">

            <div className="tsp-footer-info">
<span>
                Yaranma:{" "}
                {
                  task.createdAt
                }
              </span>

            </div>

            {isOwner && (
              <button
                className="tsp-delete-btn"
                onClick={
                  handleDelete
                }
              >
                <FaTrash /> Sil
              </button>
            )}

          </div>

        </div>
      </div>
    );
  }

  // ============================================================
  // 2. NƏZARƏTÇİ
  // ============================================================

  if (
    isObserver &&
    !isOwner
  ) {
    return (
      <div
        className={
          overlayClass
        }
        onClick={
          requestClose
        }
      >
        <div
          className="tsp-panel"
          onClick={(e) =>
            e.stopPropagation()
          }
        >

          {renderExecutionModal()}

          <div className="tsp-header">

            <div className="tsp-header-left">

              <div className="tsp-checkbox" />

              {editingName ? (
                <textarea
                  className="tsp-name-input tsp-name-textarea"
                  title={task.title}
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  onBlur={handleNameSave}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleNameSave();
                    }
                    if (e.key === "Escape") {
                      setTaskName(task.title);
                      setEditingName(false);
                    }
                  }}
                  autoFocus
                  rows={1}
                  ref={(el) => {
                    if (!el) return;
                    el.style.height = "auto";
                    el.style.height = `${el.scrollHeight}px`;
                  }}
                />
              ) : (
                <h3
                  className="tsp-name"
                  onClick={() =>
                    setEditingName(
                      true,
                    )
                  }
                  title={task.title}
                >
                  {
                    task.title
                  }
                </h3>
              )}

            </div>

            <div className="tsp-header-right">

              <div className="tsp-icra-header-btns">

                <button
                  className={`tsp-icra-header-btn${
                    canTakeIntoExecution
                      ? " icra"
                      : " passiv"
                  }`}
                  onClick={() => {
                    if (
                      canTakeIntoExecution
                    ) {
                      setExecutionModalMode(
                        "icra",
                      );

                      setIsExecutionModalOpen(
                        true,
                      );
                    }
                  }}
                >
                  İcraya götür
                </button>

                <button
                  type="button"
                  className={`tsp-icra-header-btn${canRevertExecution ? " revert" : " revert-passiv"}`}
                  title={
                    canRevertExecution
                      ? "İcraya götürməni geri götür"
                      : "Yalnız 'icrada' statusunda olan icraçı (tamamlanmanı təhvil verən deyilsə) icranı geri götürə bilər"
                  }
                  disabled={!canRevertExecution}
                  onClick={() => void handleRevertExecution()}
                >
                  ↩ İcranı geri götür
                </button>

                <button
                  className={`tsp-icra-header-btn${
                    canMarkTaskComplete ? " tamamla" : " passiv"
                  }`}
                  title={
                    canDirectCompleteTask
                      ? "Dərhal tamamla"
                      : !isCurrentAssignee
                        ? "Tapşırıq artıq başqa icraçıya yönləndirilib"
                        : myStatus === "gozlenir"
                          ? "Əvvəlcə tapşırığı icraya götürün"
                          : undefined
                  }
                  onClick={() => {
                    if (!canMarkTaskComplete) return;
                    if (canDirectCompleteTask) {
                      void handleDirectComplete();
                      return;
                    }
                    setExecutionModalMode("tamamla");
                    setIsExecutionModalOpen(true);
                  }}
                >
                  <FaCheckDouble /> Tamamla
                </button>

                {canReviewTaskCompletion && (
                  <button
                    type="button"
                    className="tsp-icra-header-btn reject-completion"
                    title="İcraçının göndərdiyi tamamlanmanı qəbul etmirəm (düzəlişə qaytar)"
                    onClick={() => void handleRejectCompletion()}
                  >
                    <FaTimes /> Qəbul etmə
                  </button>
                )}

                <button
                  type="button"
                  className={`tsp-icra-header-btn${canWithdrawCompletion ? " revert" : " revert-passiv"}`}
                  title={
                    canWithdrawCompletion
                      ? "Tamamlamanı geri götür"
                      : "Yalnız təsdiq gözləyən tamamlanma geri götürülə bilər"
                  }
                  disabled={!canWithdrawCompletion}
                  onClick={() => void handleWithdrawCompletion()}
                >
                  ↩ Tamamlamanı geri götür
                </button>


              </div>

              <span
                className={`tsp-star${
                  task.id && taskFavoriteIds.includes(task.id)
                    ? " aktiv"
                    : ""
                }`}
                title={
                  task.id && taskFavoriteIds.includes(task.id)
                    ? "Favoritlərdən çıxar"
                    : "Favoritlərə əlavə et"
                }
                onClick={() => void handleTaskFavoriteToggle()}
              >
                {task.id && taskFavoriteIds.includes(task.id)
                  ? "★"
                  : "☆"}
              </span>

              <button
                className="tsp-close"
                onClick={
                  requestClose
                }
              >
                <FaTimes />
              </button>

            </div>

          </div>

          <div className="tsp-columns">

            <div className="tsp-col-left">

              <div className="tsp-col-scroll">

                <div className="tsp-section">

                  <div className="tsp-sub-add">

                    <FaPlus className="tsp-sub-add-icon" />

                    <input
                      type="text"
                      className="tsp-sub-add-input"
                      placeholder="Alt tapşırıq əlavə et..."
                      value={
                        newSubTaskTitle
                      }
                      onChange={(e) =>
                        setNewSubTaskTitle(
                          e.target
                            .value,
                        )
                      }
                      onKeyDown={
                        handleAddSubTask
                      }
                    />

                  </div>

                  {activeSubs.length > 0 && (
                    <div className="tsp-sub-list">
                      {activeSubs.map((sub) => renderSubTaskItem(sub, "full"))}
                    </div>
                  )}

                  {renderCompletedSubTasks("full")}

                </div>

                <div className="tsp-section">

                  <div className="tsp-section-header">
                    <span>
                      👤 İcraçılar (
                      {
                        people.length
                      }
                      )
                    </span>
                  </div>

                  {people.length >
                    0 && (
                    <div className="tsp-icracilar">

                      {people.map(
                        (s) => (
                          <div
                            key={
                              s.login
                            }
                            className={`tsp-icraci status-${
                              (s as any)
                                .status ||
                              "gozlenir"
                            }`}
                          >

                            {(s as any)
                              .isObserver && (
                              <span className="tsp-nezaretci-n">
                                N
                              </span>
                            )}

                            <span
                              className="tsp-icraci-ad"
                              onClick={() => void handleToggleObserver(s)}
                              title={
                                (s as any).isObserver
                                  ? "Nəzarətçilikdən çıxart"
                                  : "Nəzarətçi təyin et"
                              }
                            >
                              {
                                s.fullName
                              }
                            </span>

                            <FaTimes
                              className="tsp-icraci-sil"
                              onClick={() =>
                                onUpdateTask(
                                  {
                                    ...task,
                                    assignees:
                                      people.filter(
                                        (x) =>
                                          x.login !==
                                          s.login,
                                      ),
                                  },
                                )
                              }
                            />

                          </div>
                        ),
                      )}

                    </div>
                  )}

                </div>

                {renderRoutingHistory()}

                <div className="tsp-section tsp-row-section">

                  <div className="tsp-row-item">

                    <div className="tsp-section-header">
                      <FaCalendarAlt className="tsp-section-icon" />

                      <span>
                        Son icra tarixi
                      </span>
                    </div>

                    <input
                      type="date"
                      className="tsp-date-input"
                      value={
                        deadline
                      }
                      onChange={(e) =>
                        handleDeadlineChange(
                          e.target
                            .value,
                        )
                      }
                    />

                    <select
                      className="tsp-recurrence-select"
                      value={recurrence}
                      onChange={(e) => handleRecurrenceChange(e.target.value)}
                      title="Təkrarlanma"
                    >
                      <option value="None">Təkrarlanmır</option>
                      <option value="Daily">Hər gün</option>
                      <option value="Weekly">Hər həftə</option>
                      <option value="Monthly">Hər ay</option>
                      <option value="Yearly">Hər il</option>
                    </select>

                  </div>

                  <div className="tsp-row-item">

                    <div
                      className="tsp-section-header"
                      onClick={() =>
                        fileInputRef.current?.click()
                      }
                    >
                      <FaPaperclip className="tsp-section-icon" />

                      <span>
                        Fayl əlavə et
                      </span>
                    </div>

                    <input
                      ref={
                        fileInputRef
                      }
                      type="file"
                      style={{
                        display:
                          "none",
                      }}
                      onChange={
                        handleFileAdd
                      }
                    />

                    {(task.files ||
                      []).length >
                      0 && (
                      <div className="tsp-files">

                        {(
                          task.files ||
                          []
                        ).map(
                          (
                            f,
                            i,
                          ) => (
                            <div
                              key={
                                i
                              }
                              className="tsp-file-item"
                            >

                              <span className="tsp-file-name">
                                📎{" "}
                                {
                                  f.name
                                }
                              </span>

                              <span className="tsp-file-size">
                                {formatFileSize(
                                  f.size,
                                )}
                              </span>

                              <FaTrash
                                className="tsp-file-del"
                                onClick={() =>
                                  handleFileRemove(
                                    i,
                                  )
                                }
                              />

                            </div>
                          ),
                        )}

                      </div>
                    )}

                  </div>

                </div>

                <div className="tsp-section">

                  <textarea
                    className="tsp-qeyd"
                    placeholder={isOwner ? "Qeyd əlavə et..." : "Qeyd yoxdur"} readOnly={!isOwner}
                    value={
                      note
                    }
                    onChange={(e) =>
                      setNote(
                        e.target
                          .value,
                      )
                    }
                    onBlur={
                      handleNoteSave
                    }
                    onKeyDown={handleNoteKeyDown}
                    rows={
                      2
                    }
                  />

                </div>

                <div className="tsp-section tsp-user-section">

                  <div className="tsp-section-header">
                    <span>
                      👥 İstifadəçilər
                    </span>
                  </div>

                  <div className="tsp-user-search">

                    <FaSearch className="tsp-user-search-icon" />

                    <input
                      type="text"
                      placeholder="Ad axtar..."
                      value={
                        userSearch
                      }
                      onChange={(e) =>
                        setUserSearch(
                          e.target
                            .value,
                        )
                      }
                    />

                  </div>

                  <div className="tsp-user-list">

                    {filteredUsers.length ===
                    0 ? (
                      <p className="tsp-empty-sm">
                        İstifadəçi tapılmadı
                      </p>
                    ) : (
                      filteredUsers.map(
                        (u) => {
                          const isSelected =
                            people.some(
                              (s) =>
                                s.login ===
                                u.login,
                            );

                          const departmentName =
                            getDepartmentName(
                              u.departmentId,
                            );

                          return (
                            <div
                              key={
                                u.login
                              }
                              className={`tsp-user-card-sm${
                                isSelected
                                  ? " selected"
                                  : ""
                              }`}
                              onClick={() =>
                                toggleAssignee(u)
                              }
                            >

                              <div className="tsp-user-card-sm-avatar">
                                {u.fullName
                                  .charAt(
                                    0,
                                  )
                                  .toUpperCase()}
                              </div>

                              <div className="tsp-user-card-sm-info">

                                <span className="tsp-user-card-sm-name">
                                  {
                                    u.fullName
                                  }
                                </span>

                                <span className="tsp-user-card-sm-meta">
                                  {
                                    getRoleDisplayName(u.role)
                                  }

                                  {u.rank
                                    ? ` • ${u.rank}`
                                    : ""}

                                  {departmentName
                                    ? ` • ${departmentName}`
                                    : ""}
                                </span>

                              </div>

                              {normalizeUserRole(u.role) !== "DepartmentAdmin" && (
                                <button
                                  type="button"
                                  className={`tsp-user-fav-btn${u.id && favoriteIds.includes(u.id) ? " active" : ""}`}
                                  title={u.id && favoriteIds.includes(u.id) ? "Favoritlərdən çıxar" : "Favoritlərə əlavə et"}
                                  onClick={(e) => { e.stopPropagation(); void toggleFavorite(u); }}
                                >
                                  {u.id && favoriteIds.includes(u.id) ? <FaStar /> : <FaRegStar />}
                                </button>
                              )}

                              <div
                                className={`tsp-user-card-sm-check${
                                  isSelected
                                    ? " active"
                                    : ""
                                }`}
                              >
                                {isSelected ? (
                                  <FaCheckCircle />
                                ) : (
                                  <FaRegCircle />
                                )}
                              </div>

                            </div>
                          );
                        },
                      )
                    )}

                  </div>

                </div>

              </div>

            </div>

            {renderMessages()}

          </div>

          <div className="tsp-footer">

            <div className="tsp-footer-info">
<span>
                Yaranma:{" "}
                {
                  task.createdAt
                }
              </span>

            </div>

          </div>

        </div>
      </div>
    );
  }

  // ============================================================
  // 3. İCRAÇI
  // ============================================================

  if (
    isAssignee &&
    !isOwner
  ) {
    return (
      <div
        className={
          overlayClass
        }
        onClick={
          requestClose
        }
      >
        <div
          className="tsp-panel"
          onClick={(e) =>
            e.stopPropagation()
          }
        >

          {renderExecutionModal()}

          <div className="tsp-header">

            <div className="tsp-header-left">

              <div className="tsp-checkbox" />

              <h3 className={`tsp-name${taskTitleExpanded ? " expanded" : ""}`} title={task.title} onClick={() => setTaskTitleExpanded((prev) => !prev)}>
                {
                  task.title
                }
              </h3>

            </div>

            <div className="tsp-header-right">

              <div className="tsp-icra-header-btns">

                <button
                  className={`tsp-icra-header-btn${
                    canTakeIntoExecution
                      ? " icra"
                      : " passiv"
                  }`}
                  onClick={() => {
                    if (
                      canTakeIntoExecution
                    ) {
                      setExecutionModalMode(
                        "icra",
                      );

                      setIsExecutionModalOpen(
                        true,
                      );
                    }
                  }}
                >
                  İcraya götür
                </button>

                <button
                  type="button"
                  className={`tsp-icra-header-btn${canRevertExecution ? " revert" : " revert-passiv"}`}
                  title={
                    canRevertExecution
                      ? "İcraya götürməni geri götür"
                      : "Yalnız 'icrada' statusunda olan icraçı (tamamlanmanı təhvil verən deyilsə) icranı geri götürə bilər"
                  }
                  disabled={!canRevertExecution}
                  onClick={() => void handleRevertExecution()}
                >
                  ↩ İcranı geri götür
                </button>

                <button
                  className={`tsp-icra-header-btn${
                    canMarkTaskComplete ? " tamamla" : " passiv"
                  }`}
                  title={
                    canDirectCompleteTask
                      ? "Dərhal tamamla"
                      : !isCurrentAssignee
                        ? "Tapşırıq artıq başqa icraçıya yönləndirilib"
                        : myStatus === "gozlenir"
                          ? "Əvvəlcə tapşırığı icraya götürün"
                          : undefined
                  }
                  onClick={() => {
                    if (!canMarkTaskComplete) return;
                    if (canDirectCompleteTask) {
                      void handleDirectComplete();
                      return;
                    }
                    setExecutionModalMode("tamamla");
                    setIsExecutionModalOpen(true);
                  }}
                >
                  <FaCheckDouble /> Tamamla
                </button>

                {canReviewTaskCompletion && (
                  <button
                    type="button"
                    className="tsp-icra-header-btn reject-completion"
                    title="İcraçının göndərdiyi tamamlanmanı qəbul etmirəm (düzəlişə qaytar)"
                    onClick={() => void handleRejectCompletion()}
                  >
                    <FaTimes /> Qəbul etmə
                  </button>
                )}

                <button
                  type="button"
                  className={`tsp-icra-header-btn${canWithdrawCompletion ? " revert" : " revert-passiv"}`}
                  title={
                    canWithdrawCompletion
                      ? "Tamamlamanı geri götür"
                      : "Yalnız təsdiq gözləyən tamamlanma geri götürülə bilər"
                  }
                  disabled={!canWithdrawCompletion}
                  onClick={() => void handleWithdrawCompletion()}
                >
                  ↩ Tamamlamanı geri götür
                </button>


              </div>

              <span
                className={`tsp-star${
                  task.id && taskFavoriteIds.includes(task.id)
                    ? " aktiv"
                    : ""
                }`}
                title={
                  task.id && taskFavoriteIds.includes(task.id)
                    ? "Favoritlərdən çıxar"
                    : "Favoritlərə əlavə et"
                }
                onClick={() => void handleTaskFavoriteToggle()}
              >
                {task.id && taskFavoriteIds.includes(task.id)
                  ? "★"
                  : "☆"}
              </span>

              <button
                className="tsp-close"
                onClick={
                  requestClose
                }
              >
                <FaTimes />
              </button>

            </div>

          </div>

          <div className="tsp-columns">

            <div className="tsp-col-left">

              <div className="tsp-col-scroll">

                {(activeSubs.length > 0 ||
                  completedSubs.length > 0) && (
                  <div className="tsp-section">

                    {activeSubs.length > 0 && (
                      <>
                        <div className="tsp-section-header">
                          <span>
                            📋 Alt tapşırıqlar
                          </span>
                        </div>

                        <div className="tsp-sub-list">
                          {activeSubs.map((sub) => renderSubTaskItem(sub, "executor"))}
                        </div>
                      </>
                    )}

                    {renderCompletedSubTasks("executor")}

                  </div>
                )}

                <div className="tsp-section">

                  <div className="tsp-section-header">
                    <span>
                      👤 İcraçılar (
                      {
                        people.length
                      }
                      )
                    </span>
                  </div>

                  {people.length >
                    0 && (
                    <div className="tsp-icracilar">

                      {people.map(
                        (s) => (
                          <div
                            key={
                              s.login
                            }
                            className={`tsp-icraci status-${
                              (s as any)
                                .status ||
                              "gozlenir"
                            }`}
                          >

                            {(s as any)
                              .isObserver && (
                              <span className="tsp-nezaretci-n">
                                N
                              </span>
                            )}
                            <span
                              className="tsp-icraci-ad"
                              onClick={() => void handleToggleObserver(s)}
                              title={
                                (s as any).isObserver
                                  ? "Nəzarətçilikdən çıxart"
                                  : "Nəzarətçi təyin et"
                              }
                            >
                              {
                                s.fullName
                              }
                            </span>

                          </div>
                        ),
                      )}

                    </div>
                  )}

                </div>

                {renderRoutingHistory()}

                {renderDelegationPanel()}

                {deadline && (
                  <div className="tsp-section">

                    <div className="tsp-section-header">
                      <FaCalendarAlt className="tsp-section-icon" />

                      <span>
                        Son icra tarixi
                      </span>
                    </div>

                    <span className="tsp-date-text">
                      {
                        deadline
                      }
                      {recurrenceLabelAz(recurrence) ? ` • ${recurrenceLabelAz(recurrence)}` : ""}
                    </span>

                  </div>
                )}

                {(task.files ||
                  []).length >
                  0 && (
                  <div className="tsp-section">

                    <div className="tsp-section-header">
                      <FaPaperclip className="tsp-section-icon" />

                      <span>
                        Fayllar
                      </span>
                    </div>

                    <div className="tsp-files">

                      {(
                        task.files ||
                        []
                      ).map(
                        (f, i) => (
                          <div
                            key={
                              i
                            }
                            className="tsp-file-item"
                          >

                            <a
                              href={
                                f.base64
                              }
                              download={
                                f.name
                              }
                              className="tsp-file-name"
                            >
                              📎{" "}
                              {
                                f.name
                              }
                            </a>

                            <span className="tsp-file-size">
                              {formatFileSize(
                                f.size,
                              )}
                            </span>

                          </div>
                        ),
                      )}

                    </div>

                  </div>
                )}

                <div className="tsp-section">
                  <textarea
                    className="tsp-qeyd"
                    placeholder={isOwner ? "Qeyd əlavə et..." : "Qeyd yoxdur"}
                    readOnly={!isOwner}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    onBlur={handleNoteSave}
                    onKeyDown={handleNoteKeyDown}
                    rows={2}
                  />
                </div>

              </div>

            </div>

            {renderMessages()}

          </div>

          <div className="tsp-footer">

            <div className="tsp-footer-info">
<span>
                Yaranma:{" "}
                {
                  task.createdAt
                }
              </span>

            </div>

          </div>

        </div>
      </div>
    );
  }

  // ============================================================
  // 4. OWNER
  // ============================================================

  return (
    <div
      className={
        overlayClass
      }
      onClick={
        requestClose
      }
    >
      <div
        className="tsp-panel"
        onClick={(e) =>
          e.stopPropagation()
        }
      >

        <div className="tsp-header">

          <div className="tsp-header-left">

              <div
                className="tsp-checkbox"
                onClick={
                  handleComplete
                }
                title={canDirectCompleteTask ? "Dərhal tamamla" : undefined}
              />

              {editingName ? (
                <textarea
                  className="tsp-name-input tsp-name-textarea"
                  title={task.title}
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  onBlur={handleNameSave}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleNameSave();
                    }
                    if (e.key === "Escape") {
                      setTaskName(task.title);
                      setEditingName(false);
                    }
                  }}
                  autoFocus
                  rows={1}
                  ref={(el) => {
                    if (!el) return;
                    el.style.height = "auto";
                    el.style.height = `${el.scrollHeight}px`;
                  }}
                />
            ) : (
                <h3
                  className="tsp-name"
                  onClick={() =>
                    setEditingName(
                      true,
                    )
                  }
                  title={task.title}
                >
                {
                  task.title
                }
              </h3>
            )}

          </div>

          <div className="tsp-header-right">

            {canDirectCompleteTask && (
              <button
                type="button"
                className={`tsp-icra-header-btn${canMarkTaskComplete ? " tamamla" : " passiv"}`}
                title="Dərhal tamamla"
                disabled={!canMarkTaskComplete}
                onClick={() => void handleDirectComplete()}
              >
                <FaCheckDouble /> Tamamla
              </button>
            )}

            {canReviewTaskCompletion && (
              <button
                type="button"
                className="tsp-icra-header-btn reject-completion"
                title="İcraçının göndərdiyi tamamlanmanı qəbul etmirəm (düzəlişə qaytar)"
                onClick={() => void handleRejectCompletion()}
              >
                <FaTimes /> Qəbul etmə
              </button>
            )}

            <span
              className={`tsp-star${
                task.id && taskFavoriteIds.includes(task.id)
                  ? " aktiv"
                  : ""
              }`}
              title={
                task.id && taskFavoriteIds.includes(task.id)
                  ? "Favoritlərdən çıxar"
                  : "Favoritlərə əlavə et"
              }
              onClick={() => void handleTaskFavoriteToggle()}
            >
              {task.id && taskFavoriteIds.includes(task.id)
                ? "★"
                : "☆"}
            </span>

            <button
              className="tsp-close"
              onClick={
                requestClose
              }
            >
              <FaTimes />
            </button>

          </div>

        </div>

        <div className="tsp-columns">

          <div className="tsp-col-left">

            <div className="tsp-col-scroll">

              <div className="tsp-section">

                <div className="tsp-sub-add">

                  <FaPlus className="tsp-sub-add-icon" />

                  <input
                    type="text"
                    className="tsp-sub-add-input"
                    placeholder="Alt tapşırıq əlavə et..."
                    value={
                      newSubTaskTitle
                    }
                    onChange={(e) =>
                      setNewSubTaskTitle(
                        e.target
                          .value,
                      )
                    }
                    onKeyDown={
                      handleAddSubTask
                    }
                  />

                </div>

                {activeSubs.length > 0 && (
                  <div className="tsp-sub-list">
                    {activeSubs.map((sub) => renderSubTaskItem(sub, "full"))}
                  </div>
                )}

                {renderCompletedSubTasks("full")}

              </div>

              <div className="tsp-section">

                <div className="tsp-section-header">
                  <span>
                    👤 İcraçılar (
                    {
                      people.length
                    }
                    )
                  </span>
                </div>

                {people.length >
                  0 && (
                  <div className="tsp-icracilar">

                    {people.map(
                      (s) => (
                        <div
                          key={
                            s.login
                          }
                          className={`tsp-icraci status-${
                            (s as any)
                              .status ||
                            "gozlenir"
                          }${
                            (s as any)
                              .isObserver
                              ? " isObserver"
                              : ""
                          }`}
                        >

                          {(s as any)
                            .isObserver && (
                            <span className="tsp-nezaretci-n">
                              N
                            </span>
                          )}

                          <span
                            className="tsp-icraci-ad"
                            onClick={() => {
                              const wasObserver =
                                (s as any)
                                  .isObserver;

                              const updated =
                                people.map(
                                  (x) =>
                                    x.login ===
                                    s.login
                                      ? {
                                          ...x,
                                          isObserver:
                                            !wasObserver,
                                        }
                                      : x,
                                );

                              const sorted =
                                [
                                  ...updated.filter(
                                    (x) =>
                                      (
                                        x as any
                                      )
                                        .isObserver,
                                  ),
                                  ...updated.filter(
                                    (x) =>
                                      !(
                                        x as any
                                      )
                                        .isObserver,
                                  ),
                                ];

                              onUpdateTask({
                                ...task,
                                assignees:
                                  sorted,
                              });
                            }}
                            title={
                              (s as any)
                                .isObserver
                                ? "Nəzarətçilikdən çıxart"
                                : "Nəzarətçi təyin et"
                            }
                          >
                            {
                              s.fullName
                            }
                          </span>

                          <FaTimes
                            className="tsp-icraci-sil"
                            onClick={() =>
                              onUpdateTask(
                                {
                                  ...task,
                                  assignees:
                                    people.filter(
                                      (x) =>
                                        x.login !==
                                        s.login,
                                    ),
                                },
                              )
                            }
                          />

                        </div>
                      ),
                    )}

                  </div>
                )}

              </div>

              {renderRoutingHistory()}

              <div className="tsp-section tsp-row-section">

                <div className="tsp-row-item">

                  <div className="tsp-section-header">

                    <FaCalendarAlt className="tsp-section-icon" />

                    <span>
                      Son icra tarixi
                    </span>

                  </div>

                  <input
                    type="date"
                    className="tsp-date-input"
                    value={
                      deadline
                    }
                    onChange={(e) =>
                      handleDeadlineChange(
                        e.target
                          .value,
                      )
                    }
                  />

                  <select
                    className="tsp-recurrence-select"
                    value={recurrence}
                    onChange={(e) => handleRecurrenceChange(e.target.value)}
                    title="Təkrarlanma"
                  >
                    <option value="None">Təkrarlanmır</option>
                    <option value="Daily">Hər gün</option>
                    <option value="Weekly">Hər həftə</option>
                    <option value="Monthly">Hər ay</option>
                    <option value="Yearly">Hər il</option>
                  </select>

                </div>

                <div className="tsp-row-item">

                  <div
                    className="tsp-section-header"
                    onClick={() =>
                      fileInputRef.current?.click()
                    }
                  >
                    <FaPaperclip className="tsp-section-icon" />

                    <span>
                      Fayl əlavə et
                    </span>

                  </div>

                  <input
                    ref={
                      fileInputRef
                    }
                    type="file"
                    style={{
                      display:
                        "none",
                    }}
                    onChange={
                      handleFileAdd
                    }
                  />

                  {(task.files ||
                    []).length >
                    0 && (
                    <div className="tsp-files">

                      {(
                        task.files ||
                        []
                      ).map(
                        (
                          f,
                          i,
                        ) => (
                          <div
                            key={
                              i
                            }
                            className="tsp-file-item"
                          >

                            <span className="tsp-file-name">
                              📎{" "}
                              {
                                f.name
                              }
                            </span>

                            <span className="tsp-file-size">
                              {formatFileSize(
                                f.size,
                              )}
                            </span>

                            <FaTrash
                              className="tsp-file-del"
                              onClick={() =>
                                handleFileRemove(
                                  i,
                                )
                              }
                            />

                          </div>
                        ),
                      )}

                    </div>
                  )}

                </div>

              </div>

              <div className="tsp-section">

                <textarea
                  className="tsp-qeyd"
                  placeholder={isOwner ? "Qeyd əlavə et..." : "Qeyd yoxdur"} readOnly={!isOwner}
                  value={
                    note
                  }
                  onChange={(e) =>
                    setNote(
                      e.target
                        .value,
                    )
                  }
                  onBlur={
                    handleNoteSave
                  }
                  onKeyDown={handleNoteKeyDown}
                  rows={
                    2
                  }
                />

              </div>

              <div className="tsp-section tsp-user-section">

                <div className="tsp-section-header">
                  <span>
                    👥 İstifadəçilər
                  </span>
                </div>

                <div className="tsp-user-search">

                  <FaSearch className="tsp-user-search-icon" />

                  <input
                    type="text"
                    placeholder="Ad axtar..."
                    value={
                      userSearch
                    }
                    onChange={(e) =>
                      setUserSearch(
                        e.target
                          .value,
                      )
                    }
                  />

                </div>

                <div className="tsp-user-list">

                  {filteredUsers.length ===
                  0 ? (
                    <p className="tsp-empty-sm">
                      İstifadəçi tapılmadı
                    </p>
                  ) : (
                    filteredUsers.map(
                      (u) => {

                    const isSelected =
                      people.some(
                        (s) =>
                          s.login ===
                          u.login,
                      );

                        const departmentName =
                          getDepartmentName(
                            u.departmentId,
                          );

                        return (
                          <div
                            key={
                              u.login
                            }
                            className={`tsp-user-card-sm${
                              isSelected
                                ? " selected"
                                : ""
                            }`}
                            onClick={() =>
                              toggleAssignee(u)
                            }
                          >

                            <div className="tsp-user-card-sm-avatar">
                              {u.fullName
                                .charAt(
                                  0,
                                )
                                .toUpperCase()}
                            </div>

                            <div className="tsp-user-card-sm-info">

                              <span className="tsp-user-card-sm-name">
                                {
                                  u.fullName
                                }
                              </span>

                              <span className="tsp-user-card-sm-meta">
                                {
                                  getRoleDisplayName(u.role)
                                }

                                {u.rank
                                  ? ` • ${u.rank}`
                                  : ""}

                                {departmentName
                                  ? ` • ${departmentName}`
                                  : ""}
                              </span>

                            </div>

                            {normalizeUserRole(u.role) !== "DepartmentAdmin" && (
                              <button
                                type="button"
                                className={`tsp-user-fav-btn${u.id && favoriteIds.includes(u.id) ? " active" : ""}`}
                                title={u.id && favoriteIds.includes(u.id) ? "Favoritlərdən çıxar" : "Favoritlərə əlavə et"}
                                onClick={(e) => { e.stopPropagation(); void toggleFavorite(u); }}
                              >
                                {u.id && favoriteIds.includes(u.id) ? <FaStar /> : <FaRegStar />}
                              </button>
                            )}

                            <div
                              className={`tsp-user-card-sm-check${
                                isSelected
                                  ? " active"
                                  : ""
                              }`}
                            >
                              {isSelected ? (
                                <FaCheckCircle />
                              ) : (
                                <FaRegCircle />
                              )}
                            </div>

                          </div>
                        );
                      },
                    )
                  )}

                </div>

              </div>

            </div>

          </div>

          {renderMessages()}

        </div>

        <div className="tsp-footer">

          <div className="tsp-footer-info">
<span>
              Yaranma:{" "}
              {
                task.createdAt
              }
            </span>

          </div>

          <button
            className="tsp-delete-btn"
            onClick={
              handleDelete
            }
          >
            <FaTrash /> Sil
          </button>

        </div>

      </div>
    </div>
  );
}

export default TaskSidePanel;
