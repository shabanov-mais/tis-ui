import { useState, useEffect, useRef } from "react";
import {
  canDelegateTaskTo,
  usersAPI,
  mapUserDto,
  bolmelerAPI,
  mapBolmeDto,
  tasksAPI,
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
  FaCheck,
  FaReply,
  FaArrowRight,
} from "react-icons/fa";
import type {
  NewTask,
  ShexsStatus,
  Mesaj,
  SubTask,
} from "../TaskModal/TaskModal";
import { appAlert, appConfirm } from "../../services/dialogService";
import "./TaskSidePanel.css";

interface User {
  id?: string;
  login: string;
  parol: string;
  rol: string;
  adSoyad: string;
  companyId?: string;
  bolmeId?: string;
  rutbe?: string;
  rutbeHerbidir?: boolean;
  rutbeIyerarxiyaSirasi?: number;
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
}

function getMyStatus(task: NewTask, login: string): string {
  const people = Array.isArray(task.secilmisShexsler)
    ? task.secilmisShexsler
    : [];

  const s = people.find(
    (item) => item.login === login,
  );

  return (s as any)?.status || "gozlenir";
}

function mapCommentToMessage(
  comment: any,
  fallback: Mesaj,
): Mesaj {
  const fileName =
    comment.fileName ||
    comment.FileName;

  return {
    id: (
      comment.id ||
      comment.Id ||
      fallback.id
    ).toString(),

    yazanLogin:
      comment.authorLogin ||
      comment.AuthorLogin ||
      fallback.yazanLogin,

    yazanAd:
      comment.authorName ||
      comment.AuthorName ||
      fallback.yazanAd,

    metn:
      comment.text ||
      comment.Text ||
      fallback.metn,

    tarix:
      comment.createdAt ||
      comment.CreatedAt
        ? formatApiDateTime(
            comment.createdAt || comment.CreatedAt,
          )
        : fallback.tarix,

    fayl: fileName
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
      : fallback.fayl,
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
    oxuyanlar:
      comment.readBy ||
      comment.ReadBy ||
      fallback.oxuyanlar ||
      [],
    silinib:
      comment.isDeleted ??
      comment.IsDeleted ??
      fallback.silinib ??
      false,
  };
}

function TaskSidePanel({
  task,
  currentUser,
  onClose,
  onUpdateTask,
  onDeleteTask,
}: TaskSidePanelProps) {
  const [editingName, setEditingName] =
    useState(false);

  const [isClosing, setIsClosing] =
    useState(false);

  const [taskName, setTaskName] =
    useState(task.tapsirigAdi);

  const [deadline, setDeadline] =
    useState(task.deadline);

  const [qeyd, setQeyd] =
    useState(task.qeyd);

  const [mesaj, setMesaj] =
    useState("");

  const [yeniSubTask, setYeniSubTask] =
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

  const [allUsers, setAllUsers] =
    useState<User[]>([]);

  const [bolmeler, setBolmeler] =
    useState<
      { id: string; ad: string }[]
    >([]);

  const [
    editingMsgId,
    setEditingMsgId,
  ] = useState<string | null>(null);

  const [replyingTo, setReplyingTo] =
    useState<Mesaj | null>(null);

  const [icraModal, setIcraModal] =
    useState(false);

  const [
    icraModalTip,
    setIcraModalTip,
  ] = useState<
    "icra" | "tamamla"
  >("icra");

  const [
    icraFayl,
    setIcraFayl,
  ] = useState<{
    name: string;
    size: number;
    type: string;
    base64: string;
  } | null>(null);

  const icraFileRef =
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
    task.verenLogin ===
    currentUser.login;

  const people = Array.isArray(
    task.secilmisShexsler,
  )
    ? task.secilmisShexsler
    : [];

  const subs = Array.isArray(
    task.altTapsiriglar,
  )
    ? task.altTapsiriglar
    : [];

  const getSubTaskAssignees = (
    sub: SubTask,
  ) => Array.isArray(sub.icracilar)
    ? sub.icracilar
    : sub.icraciId
      ? [{
          id: sub.icraciId,
          ad: sub.icraciAd || "",
          login: sub.icraciLogin || "",
        }]
      : [];

  const getSubTaskAssigneeInitials = (sub: SubTask) =>
    getSubTaskAssignees(sub)
      .map(({ ad }) => {
        const parts = ad.trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return "";

        const first = Array.from(parts[0])[0];
        const last = parts.length > 1
          ? Array.from(parts[parts.length - 1])[0]
          : undefined;

        return [first, last]
          .filter((initial): initial is string => Boolean(initial))
          .map((initial) => `${initial.toLocaleUpperCase("az-AZ")}.`)
          .join("");
      })
      .filter(Boolean)
      .join(", ");

  const getSubTaskAssigneeNames = (sub: SubTask) =>
    getSubTaskAssignees(sub).map((assignee) => assignee.ad).join(", ");

  const getSubTaskAssigneeIds = (
    sub: SubTask,
  ) => subTaskAssigneeSelection[sub.id] ??
    getSubTaskAssignees(sub).map(assignee => assignee.id);

  const isIcraci =
    people.some(
      (s) =>
        s.login ===
          currentUser.login &&
        !s.melumat,
    );

  const isNezaretci =
    people.some(
      (s) =>
        s.login ===
          currentUser.login &&
        (s as any).nezaretci,
    );

  const isDelegationMode =
    !isOwner &&
    !isNezaretci &&
    isIcraci &&
    ["SuperAdmin", "Admin", "BolmeAdmin"].includes(currentUser.rol);

  const myStatus =
    getMyStatus(
      task,
      currentUser.login,
    );
  const canSubmitTaskCompletion =
    !task.tamamlanib &&
    ["NotSubmitted", "Returned", "Approved"].includes(
      task.completionApprovalStatus || "NotSubmitted",
    );
  const canMarkTaskComplete =
    !task.tamamlanib &&
    (myStatus !== "tamamlandi" || canSubmitTaskCompletion);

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
    task.tapsirigAdi,
  );

  setDeadline(
    task.deadline,
  );

  setQeyd(
    task.qeyd,
  );

  const currentLogin =
    currentUser.login;

  const oldTaskUnread =
    Array.isArray(
      task.oxumamislar,
    )
      ? task.oxumamislar
      : [];

  const updatedTaskUnread =
    oldTaskUnread.filter(
      (login) =>
        login !==
        currentLogin,
    );

  /*
   * =========================================================
   * ALT TAPŞIRIQ BİLDİRİŞLƏRİNİ TƏMİZLƏ
   * =========================================================
   *
   * İcraçı alt tapşırığı tamamlayanda:
   *
   *   sub.oxumamislar = ["sahibLogin"]
   *
   * Sahib taskı açanda həmin login silinməlidir.
   *
   * Əks halda Dashboard yenidən taskı render edəndə
   * qırmızı nöqtəni göstərir.
   */
  const oldSubs =
    Array.isArray(
      task.altTapsiriglar,
    )
      ? task.altTapsiriglar
      : [];

  let subUnreadChanged =
    false;

  const updatedSubs =
    oldSubs.map(
      (sub: any) => {
        const unread =
          Array.isArray(
            sub?.oxumamislar,
          )
            ? sub.oxumamislar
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

          oxumamislar:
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

  /*
   * Yalnız həqiqətən unread bildiriş
   * varsa backend/local state yenilənir.
   */
  if (
    taskUnreadChanged ||
    subUnreadChanged
  ) {
    const updatedTask:
      NewTask = {
        ...task,

        oxumamislar:
          updatedTaskUnread,

        altTapsiriglar:
          updatedSubs,

        yeniMesaj:
          false,
      };

    /*
     * Ümumi task bildirişini də markAsRead edirik.
     */
    if (
      taskUnreadChanged
    ) {
      tasksAPI
        .markAsRead(
          task.id,
        )
        .catch(() => {});
    }

    /*
     * Ən vacib hissə:
     *
     * altTapsiriglar[].oxumamislar
     * artıq cari istifadəçini saxlamır.
     *
     * Dashboard bunu backend-ə yazır.
     */
    onUpdateTask(
      updatedTask,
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
  }, [task.mesajlar]);

  /* =========================================================
     BÖLMƏLƏR
     ========================================================= */

  useEffect(() => {
    bolmelerAPI
      .getAll()
      .then((data: any[]) => {
        setBolmeler(
          (data || [])
            .map(mapBolmeDto)
            .map(
              (b: any) => ({
                id: b.id,
                ad: b.ad,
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
      })
      .catch((error) => {
        setAllUsers([]);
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

  const filteredUsers =
    allUsers.filter(
      (u) => {
        if (
          u.login ===
          task.verenLogin
        ) {
          return false;
        }

        if (
          isDelegationMode &&
          (!u.id || people.some((person) => person.login === u.login))
        ) {
          return false;
        }

        if (
          !userSearch.trim()
        ) {
          return true;
        }

        return u.adSoyad
          .toLocaleLowerCase(
            "az-AZ",
          )
          .includes(
            userSearch.toLocaleLowerCase(
              "az-AZ",
            ),
          );
      },
    );

  /* =========================================================
     TASK ADI
     ========================================================= */

  const handleNameSave =
    () => {
      if (
        taskName.trim() &&
        taskName !==
          task.tapsirigAdi
      ) {
        onUpdateTask({
          ...task,
          tapsirigAdi:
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

  /* =========================================================
     QEYD
     ========================================================= */

  const handleQeydSave =
    () => {
      if (
        qeyd !==
        task.qeyd
      ) {
        onUpdateTask({
          ...task,
          qeyd,
        });
      }
    };

  /* =========================================================
     TƏCİLİ
     ========================================================= */

  const handleTeciliToggle =
    () => {
      if (!isOwner)
        return;

      onUpdateTask({
        ...task,
        tecili:
          !task.tecili,
      });
    };

  /* =========================================================
     TAMAMLA
     ========================================================= */

  const handleComplete =
    async () => {
      if (isOwner || !isIcraci || task.completionApprovalStatus === "AwaitingApproval" || task.completionApprovalStatus === "Approved")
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

  const toggleIcraci =
    (user: User) => {
      if (
        !isOwner &&
        !isNezaretci
      ) {
        return;
      }

      if (
        user.login ===
        task.verenLogin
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
        ShexsStatus[];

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
            adSoyad:
              user.adSoyad,
            icraEdilib:
              false,
          },
        ];
      }

      onUpdateTask({
        ...task,
        secilmisShexsler:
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
              const departmentName = getBolmeName(user.bolmeId);

              return (
                <div
                  key={user.login}
                  className={`tsp-user-card-sm${isSelected ? " selected" : ""}`}
                  onClick={() => toggleDelegationTarget(user)}
                >
                  <div className="tsp-user-card-sm-avatar">
                    {user.adSoyad.charAt(0).toUpperCase()}
                  </div>
                  <div className="tsp-user-card-sm-info">
                    <span className="tsp-user-card-sm-name">
                      {user.adSoyad}
                    </span>
                    <span className="tsp-user-card-sm-meta">
                      {getRoleDisplayName(user.rol)}
                      {user.rutbe ? ` • ${user.rutbe}` : ""}
                      {departmentName ? ` • ${departmentName}` : ""}
                    </span>
                  </div>
                  <div
                    className={`tsp-user-card-sm-check${
                      isSelected ? " active" : ""
                    }`}
                  >
                    {isSelected ? <FaCheckCircle /> : <FaRegCircle />}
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

  const handleIcraFileSelect =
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

      setIcraFayl({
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

  const handleIcraTesdiq =
    async () => {
      const yeniStatus:
        | "gozlenir"
        | "icrada"
        | "tamamlandi" =
        icraModalTip ===
        "tamamla"
          ? "tamamlandi"
          : "icrada";

      const updatedShexsler:
        ShexsStatus[] =
        people.map(
          (s) =>
            s.login ===
            currentUser.login
              ? {
                  ...s,
                  status:
                    yeniStatus,
                }
              : s,
        );
      const currentUserAssignee =
        updatedShexsler.find(
          (person) =>
            person.login === currentUser.login,
        );
      const activeCurrentAssignee =
        task.hazirkiIcracilar?.find((person) =>
          updatedShexsler.some(
            (updatedPerson) =>
              updatedPerson.login === person.login &&
              updatedPerson.status === "icrada",
          ),
        ) ||
        updatedShexsler.find(
          (person) => person.status === "icrada",
        );
      const nextCurrentAssignee =
        yeniStatus === "icrada"
          ? currentUserAssignee
          : activeCurrentAssignee;

      let updatedFayllar =
        [
          ...(task.fayllar ||
            []),
        ];

      if (icraFayl) {
        updatedFayllar =
          [
            ...updatedFayllar,
            icraFayl,
          ];
      }

      const statusMetn =
        yeniStatus ===
        "icrada"
          ? `✅ ${currentUser.adSoyad} tapşırığı icraya götürdü`
          : `✅✅ ${currentUser.adSoyad} tapşırığı tamamlanma üçün təqdim etdi`;

      const statusMsg:
        Mesaj = {
          id:
            Date.now().toString(),
          yazanLogin:
            currentUser.login,
          yazanAd:
            currentUser.adSoyad,
          metn:
            statusMetn,
          tarix:
            new Date().toLocaleString(
              "az-AZ",
            ),
        };

      onUpdateTask({
        ...task,
        secilmisShexsler:
          updatedShexsler,
        hazirkiIcracilar:
          nextCurrentAssignee
            ? [nextCurrentAssignee]
            : task.hazirkiIcracilar,
        fayllar:
          updatedFayllar,
        mesajlar:
          [
            ...(task.mesajlar ||
              []),
            statusMsg,
          ],
      });

      const backendStatus =
        yeniStatus ===
        "icrada"
          ? 1
          : 2;

      try {
        await tasksAPI.updateStatus(task.id, backendStatus as any);
        if (yeniStatus === "tamamlandi") {
          const submittedTask = await tasksAPI.submitCompletion(task.id);
          onUpdateTask({
            ...task,
            secilmisShexsler: updatedShexsler,
            hazirkiIcracilar: nextCurrentAssignee ? [nextCurrentAssignee] : task.hazirkiIcracilar,
            fayllar: updatedFayllar,
            mesajlar: [...(task.mesajlar || []), statusMsg],
            completionApprovalStatus: submittedTask.completionApprovalStatus,
            completionSubmittedById: submittedTask.completionSubmittedById,
            completionSubmittedAt: submittedTask.completionSubmittedAt,
            completionReviewerId: submittedTask.completionReviewerId,
            completionReviewedById: submittedTask.completionReviewedById,
            completionReviewedAt: submittedTask.completionReviewedAt,
          });
        }
      } catch (error) {
        void appAlert(error instanceof Error ? error.message : "Tapşırıq təsdiqə göndərilmədi.");
      }

      tasksAPI
        .addComment(
          task.id,
          statusMetn,
        )
        .catch(() => {});

      setIcraModal(
        false,
      );

      setIcraFayl(
        null,
      );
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
        fayllar:
          [
            ...(task.fayllar ||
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
        fayllar:
          (
            task.fayllar ||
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
        !mesaj.trim()
      )
        return;

      if (
        editingMsgId
      ) {
        const updated =
          (
            task.mesajlar ||
            []
          ).map(
            (m) =>
              m.id ===
              editingMsgId
                ? {
                    ...m,
                    metn:
                      mesaj.trim(),
                    redakte:
                      true,
                  }
                : m,
          );

        onUpdateTask({
          ...task,
          mesajlar:
            updated,
        });

        setEditingMsgId(
          null,
        );

        setMesaj(
          "",
        );

        return;
      }

      const newMsg:
        Mesaj = {
          id:
            Date.now().toString(),
          yazanLogin:
            currentUser.login,
          yazanAd:
            currentUser.adSoyad,
          metn:
            mesaj.trim(),
          tarix:
            new Date().toLocaleString(
              "az-AZ",
            ),
          replyToCommentId:
            replyingTo?.id,
          replyToAuthorName:
            replyingTo?.yazanAd,
          replyToText:
            replyingTo?.metn,
        };

      try {
        const result =
          await tasksAPI.addComment(
            task.id,
            mesaj.trim(),
            undefined,
            replyingTo?.id,
          );

        const savedMessage =
          mapCommentToMessage(
            result,
            newMsg,
          );

        const istirakcilar =
          [
            task.verenLogin,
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
          mesajlar:
            [
              ...(task.mesajlar ||
                []),
              savedMessage,
            ],
          yeniMesaj:
            true,
          oxumamislar:
            istirakcilar,
        });

        setMesaj(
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
    (m: Mesaj) => {
      setReplyingTo(null);
      setEditingMsgId(
        m.id,
      );

      setMesaj(
        m.metn,
      );

      setTimeout(
        () =>
          msgInputRef.current?.focus(),
        50,
      );
    };

  const handleReplyToMessage =
    (m: Mesaj) => {
      setEditingMsgId(null);
      setReplyingTo(m);
      setMesaj("");
      setTimeout(
        () => msgInputRef.current?.focus(),
        50,
      );
    };

  const handleDeleteMessage =
    async (message: Mesaj) => {
      if (!(await appConfirm("Bu mesajı silmək istəyirsiniz?")))
        return;

      try {
        await tasksAPI.deleteComment(task.id, message.id);
        onUpdateTask({
          ...task,
          mesajlar: (task.mesajlar || []).map((item) =>
            item.id === message.id
              ? { ...item, metn: "", fayl: undefined, silinib: true }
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

      setMesaj(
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
          Mesaj = {
            id:
              Date.now().toString(),
            yazanLogin:
              currentUser.login,
            yazanAd:
              currentUser.adSoyad,
            metn:
              `📎 ${file.name}`,
            tarix:
              new Date().toLocaleString(
                "az-AZ",
              ),
            fayl:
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
            fallback.metn,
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
          mesajlar:
            [
              ...(task.mesajlar ||
                []),
              savedMessage,
            ],
          yeniMesaj:
            true,
          oxumamislar:
            [
              task.verenLogin,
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
        yeniSubTask.trim()
      ) {
        try {
          const result =
            await tasksAPI.addSubTask(
              task.id,
              yeniSubTask.trim(),
            );

          const newSub:
            SubTask = {
              id:
                result.id ||
                result.Id,
              ad:
                result.title ||
                result.Title,
              tamamlanib:
                false,
            };

          onUpdateTask({
            ...task,
            altTapsiriglar:
              [
                ...subs,
                newSub,
              ],
          });

          setYeniSubTask(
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
        !(person as any).melumat,
    ) &&
    !sub.tamamlanib &&
    sub.approvalStatus !== "AwaitingApproval" &&
    sub.approvalStatus !== "Approved";

  const canWithdrawSubTask = (sub: SubTask) =>
    !isOwner &&
    isMySubTask(sub) &&
    people.some(
      (person) =>
        person.login === currentUser.login &&
        !(person as any).melumat,
    ) &&
    Boolean(
      currentUser.id &&
        sub.submittedById &&
        sub.submittedById.toLowerCase() === currentUser.id.toLowerCase(),
    ) &&
    !sub.tamamlanib &&
    sub.approvalStatus === "AwaitingApproval";

  const canReviewSubTask = (sub: SubTask) =>
    isOwner &&
    sub.approvalStatus === "AwaitingApproval" &&
    (!sub.reviewerId ||
      !currentUser.id ||
      sub.reviewerId === currentUser.id);

  const renderRoutingHistory = () => {
    const history = task.routingHistory?.length
      ? task.routingHistory
      : people.length > 0
        ? [{
            fromUserId: "creator",
            fromName: task.veren,
            fromLogin: task.verenLogin,
            assignedAt: "",
            recipients: people.map((person) => ({
              userId: person.id || person.login,
              fullName: person.adSoyad,
              login: person.login,
              position: person.vezife,
              rank: person.rutbe,
              isInformationOnly: Boolean(person.melumat),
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
          {[...history].reverse().map((step, index) => {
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
                  {step.recipients.map((recipient) => (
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

  const renderSubTaskApprovalControls = (sub: SubTask) => {
    const canSend = canSubmitSubTask(sub);
    const canWithdraw = canWithdrawSubTask(sub);
    const canReview = canReviewSubTask(sub);
    if (!canSend && !canWithdraw && !canReview) return null;
    return (
      <div className="tsp-sub-approval-actions">
        {canSend && <button type="button" className="tsp-sub-round-action approve" title="T\u0259sdiq\u0259 g\u00f6nd\u0259r" aria-label="T\u0259sdiq\u0259 g\u00f6nd\u0259r" onClick={() => toggleSubTask(sub.id)}><FaCheck /></button>}
        {canWithdraw && <button type="button" className="tsp-sub-round-action reject" title="T\u0259sdiqi geri g\u00f6t\u00fcr" aria-label="T\u0259sdiqi geri g\u00f6t\u00fcr" onClick={() => handleWithdrawSubTaskSubmission(sub.id)}><FaTimes /></button>}
        {canReview && <>
          <button type="button" className="tsp-sub-round-action reject" title="D\u00fcz\u0259li\u015f\u0259 qaytar" aria-label="D\u00fcz\u0259li\u015f\u0259 qaytar" onClick={() => handleReviewSubTask(sub.id, false)}><FaTimes /></button>
          <button type="button" className="tsp-sub-round-action approve" title="T\u0259sdiql\u0259" aria-label="T\u0259sdiql\u0259" onClick={() => handleReviewSubTask(sub.id, true)}><FaCheck /></button>
        </>}
      </div>
    );
  };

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
              };
            },
          );

        const updatedTask:
          NewTask = {
            ...task,
            altTapsiriglar:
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
              tamamlanib:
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
              tamamlayanId:
                result.completedById ||
                result.CompletedById ||
                undefined,
              tamamlayanAd:
                result.completedByName ||
                result.CompletedByName ||
                undefined,
              tamamlayanLogin:
                result.completedByLogin ||
                result.CompletedByLogin ||
                undefined,
            }
          : item,
      );

      onUpdateTask({
        ...task,
        altTapsiriglar: updatedSubs,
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
    if (!subTask || !canReviewSubTask(subTask)) return;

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
              tamamlanib:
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
              reviewedById:
                result.reviewedById ||
                result.ReviewedById ||
                currentUser.id,
              reviewedAt:
                result.reviewedAt ||
                result.ReviewedAt ||
                new Date().toISOString(),
              tamamlayanId:
                result.completedById ||
                result.CompletedById ||
                undefined,
              tamamlayanAd:
                result.completedByName ||
                result.CompletedByName ||
                undefined,
              tamamlayanLogin:
                result.completedByLogin ||
                result.CompletedByLogin ||
                undefined,
            }
          : item,
      );
      onUpdateTask({
        ...task,
        altTapsiriglar: updatedSubs,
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
          altTapsiriglar:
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
            .filter((person): person is ShexsStatus & { id: string } =>
              Boolean(person?.id),
            );

        onUpdateTask({
          ...task,

          altTapsiriglar:
            subs.map(
              (s) =>
                s.id ===
                subId
                  ? {
                      ...s,

                      icracilar:
                        selectedAssignees.map((person) => ({
                          id: person.id,
                          ad: person.adSoyad,
                          login: person.login,
                        })),

                      icraciId:
                        selectedAssignees[0]?.id ||
                        undefined,

                      icraciAd:
                        selectedAssignees
                          .map((person) => person.adSoyad)
                          .join(", ") ||
                        undefined,

                      icraciLogin:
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
        sub.ad,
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

          altTapsiriglar:
            subs.map(
              (s) =>
                s.id ===
                editingSubTaskId
                  ? {
                      ...s,
                      ad:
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

  const getBolmeName =
    (
      bolmeId?: string,
    ) =>
      !bolmeId
        ? ""
        : (
            bolmeler.find(
              (b) =>
                b.id ===
                bolmeId,
            )?.ad ??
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
          {!task.mesajlar ||
          task.mesajlar.length ===
            0 ? (
            <p className="tsp-empty">
              Mesaj yoxdur
            </p>
          ) : (
            task.mesajlar.map(
              (m) => (
                <div
                  key={m.id}
                  className={`tsp-msg${
                    m.yazanLogin ===
                    currentUser.login
                      ? " mine"
                      : " other"
                  }`}
                >
                  <span className="tsp-msg-ad">
                    {m.yazanAd}
                  </span>

                  {!m.silinib && m.replyToCommentId && (
                    <div className="tsp-msg-reply-quote">
                      <span className="tsp-msg-reply-author">
                        {m.replyToAuthorName || "Cavab verilən mesaj"}
                      </span>
                      <span className="tsp-msg-reply-text">
                        {m.replyToText || "Mesaj mətni yoxdur"}
                      </span>
                    </div>
                  )}

                  {m.silinib ? (
                    <span className="tsp-msg-deleted">
                      Bu mesaj silinib
                    </span>
                  ) : m.fayl ? (
                    <a
                      className="tsp-msg-fayl"
                      href={
                        m.fayl.base64
                      }
                      download={
                        m.fayl.name
                      }
                      onClick={(
                        e,
                      ) =>
                        e.stopPropagation()
                      }
                    >
                      📎{" "}
                      {
                        m.fayl
                          .name
                      }

                      <span className="tsp-msg-fayl-size">
                        (
                        {formatFileSize(
                          m.fayl
                            .size,
                        )}
                        )
                      </span>
                    </a>
                  ) : (
                    <span className="tsp-msg-metn">
                      {
                        m.metn
                      }
                    </span>
                  )}

                  <div className="tsp-msg-actions">
                    {m.yazanLogin === currentUser.login &&
                      m.oxuyanlar &&
                      m.oxuyanlar.length > 0 && (
                        <span
                          className="tsp-msg-read-status"
                          title={m.oxuyanlar.join(", ")}
                        >
                          <FaCheckDouble /> Oxundu
                        </span>
                      )}
                    <span className="tsp-msg-tarix">
                      {m.tarix}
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

          {!task.mesajlar ||
          task.mesajlar.length ===
            0 ? (
            <p className="tsp-empty">
              Hələ mesaj yoxdur
            </p>
          ) : (
            task.mesajlar.map(
              (m) => (
                <div
                  key={m.id}
                  className={`tsp-msg${
                    m.yazanLogin ===
                    currentUser.login
                      ? " mine"
                      : " other"
                  }`}
                >

                  <span className="tsp-msg-ad">
                    {m.yazanAd}
                  </span>

                  {!m.silinib && m.replyToCommentId && (
                    <div className="tsp-msg-reply-quote">
                      <span className="tsp-msg-reply-author">
                        {m.replyToAuthorName || "Cavab verilən mesaj"}
                      </span>
                      <span className="tsp-msg-reply-text">
                        {m.replyToText || "Mesaj mətni yoxdur"}
                      </span>
                    </div>
                  )}

                  {m.silinib ? (
                    <span className="tsp-msg-deleted">
                      Bu mesaj silinib
                    </span>
                  ) : m.fayl ? (
                    <a
                      className="tsp-msg-fayl"
                      href={
                        m.fayl.base64
                      }
                      download={
                        m.fayl.name
                      }
                      onClick={(
                        e,
                      ) =>
                        e.stopPropagation()
                      }
                    >
                      📎{" "}
                      {
                        m.fayl
                          .name
                      }

                      <span className="tsp-msg-fayl-size">
                        (
                        {formatFileSize(
                          m.fayl
                            .size,
                        )}
                        )
                      </span>
                    </a>
                  ) : (
                    <div className="tsp-msg-metn-row">

                      <span className="tsp-msg-metn">
                        {m.metn}

                        {(m as any)
                          .redakte && (
                          <span className="tsp-msg-redakte">
                            {" "}
                            ✎
                          </span>
                        )}
                      </span>

                      {m.yazanLogin ===
                        currentUser.login && !m.silinib && (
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
                    {m.yazanLogin === currentUser.login &&
                      m.oxuyanlar &&
                      m.oxuyanlar.length > 0 && (
                        <span
                          className="tsp-msg-read-status"
                          title={m.oxuyanlar.join(", ")}
                        >
                          <FaCheckDouble /> Oxundu
                        </span>
                      )}
                    <span className="tsp-msg-tarix">
                      {m.tarix}
                    </span>
                    {!m.silinib && (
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
                    {m.yazanLogin === currentUser.login && !m.silinib && (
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
                <span>Cavab: {replyingTo.yazanAd}</span>
                <span>{replyingTo.metn || replyingTo.fayl?.name || "Fayl"}</span>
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
                mesaj
              }
              onChange={(e) =>
                setMesaj(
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

  const renderIcraModal =
    () => {
      if (
        !icraModal
      )
        return null;

      const isIcrada =
        icraModalTip ===
        "tamamla";

      return (
        <div
          className="tsp-icra-modal-overlay"
          onClick={() =>
            setIcraModal(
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

              {isIcrada ? (
                <FaCheckDouble className="tsp-icra-modal-icon tamamla" />
              ) : (
                <FaCheckCircle className="tsp-icra-modal-icon icra" />
              )}

              <h3>
                {isIcrada
                  ? "Tapşırığı tamamla"
                  : "İcraya götür"}
              </h3>

            </div>

            <p className="tsp-icra-modal-metn">
              {isIcrada
                ? "Tapşırığı tamamladığınızı təsdiqləyirsiniz?"
                : "Tapşırığı icraya götürdüyünüzü təsdiqləyirsiniz?"}
            </p>

            {isIcrada && (
              <div className="tsp-icra-modal-fayl">

                <div className="tsp-icra-modal-fayl-label">
                  <FaPaperclip /> Sənəd əlavə et{" "}
                  <span className="tsp-icra-optional">
                    (istəyə görə)
                  </span>
                </div>

                {icraFayl ? (
                  <div className="tsp-icra-fayl-item">

                    <span>
                      📎{" "}
                      {
                        icraFayl.name
                      }
                    </span>

                    <span className="tsp-icra-fayl-size">
                      {formatFileSize(
                        icraFayl.size,
                      )}
                    </span>

                    <button
                      onClick={() =>
                        setIcraFayl(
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
                      icraFileRef.current?.click()
                    }
                  >
                    <FaPaperclip /> Fayl seç
                  </button>
                )}

                <input
                  ref={
                    icraFileRef
                  }
                  type="file"
                  style={{
                    display:
                      "none",
                  }}
                  onChange={
                    handleIcraFileSelect
                  }
                />

              </div>
            )}

            <div className="tsp-icra-modal-btns">

              <button
                className="tsp-icra-modal-cancel"
                onClick={() => {
                  setIcraModal(
                    false,
                  );

                  setIcraFayl(
                    null,
                  );
                }}
              >
                Xeyir
              </button>

              <button
                className={`tsp-icra-modal-confirm ${
                  isIcrada
                    ? "tamamla"
                    : "icra"
                }`}
                onClick={
                  handleIcraTesdiq
                }
              >
                {isIcrada ? (
                  <>
                    <FaCheckDouble /> Bəli
                  </>
                ) : (
                  <>Bəli</>
                )}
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
    task.tamamlanib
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
                className="tsp-name"
                style={{
                  textDecoration:
                    "line-through",
                  opacity:
                    0.7,
                }}
              >
                {
                  task.tapsirigAdi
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
                              "tamamlandi"
                            }`}
                          >
                            <span className="tsp-icraci-ad">
                              {
                                s.adSoyad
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
                        Son tarix
                      </span>
                    </div>

                    <span className="tsp-date-text">
                      {
                        task.deadline
                      }
                    </span>

                  </div>
                )}

                {subs.length >
                  0 && (
                  <div className="tsp-section">

                    <div className="tsp-section-header">
                      <span>
                        📋 Alt tapşırıqlar
                      </span>
                    </div>

                    <div className="tsp-sub-list">

                      {subs.map(
                        (sub) => (
                          <div
                            key={
                              sub.id
                            }
                            className={`tsp-sub-item${
                              sub.tamamlanib
                                ? " done"
                                : ""
                            }`}
                          >

                            <div className="tsp-sub-check">

                              {sub.tamamlanib ? (
                                <FaCheckCircle className="tsp-sub-check-icon done" />
                              ) : (
                                <FaRegCircle className="tsp-sub-check-icon" />
                              )}

                            </div>

                            {sub.tamamlanib &&
                              sub.tamamlayanAd && (
                                <span className="tsp-sub-completed-by">
                                  {
                                    sub.tamamlayanAd
                                  }
                                </span>
                              )}

                            <span
                              className={`tsp-sub-ad${
                                sub.tamamlanib
                                  ? " done"
                                  : ""
                              }`}
                            >
                              {
                                sub.ad
                              }
                            </span>

                          </div>
                        ),
                      )}

                    </div>

                  </div>
                )}

                {(task.fayllar ||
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
                        task.fayllar ||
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

                {task.qeyd && (
                  <div className="tsp-section">

                    <div className="tsp-section-header">
                      <span>
                        📝 Qeyd
                      </span>
                    </div>

                    <p className="tsp-icraci-qeyd">
                      {
                        task.qeyd
                      }
                    </p>

                  </div>
                )}

                {task.tamamlanmaTarixi && (
                  <div className="tsp-section">

                    <div className="tsp-section-header">
                      <span>
                        ✅ Tamamlanma tarixi
                      </span>
                    </div>

                    <span className="tsp-date-text">
                      {
                        task.tamamlanmaTarixi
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
                  task.tarix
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
    isNezaretci &&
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

          {renderIcraModal()}

          <div className="tsp-header">

            <div className="tsp-header-left">

              <div className="tsp-checkbox">
                <FaRegCircle className="tsp-check-icon" />
              </div>

              {editingName ? (
                <input
                  className="tsp-name-input"
                  value={
                    taskName
                  }
                  onChange={(e) =>
                    setTaskName(
                      e.target
                        .value,
                    )
                  }
                  onBlur={
                    handleNameSave
                  }
                  onKeyDown={(e) =>
                    e.key ===
                      "Enter" &&
                    handleNameSave()
                  }
                  autoFocus
                />
              ) : (
                <h3
                  className="tsp-name"
                  onClick={() =>
                    setEditingName(
                      true,
                    )
                  }
                  title="Klikləyib adı dəyişin"
                >
                  {
                    task.tapsirigAdi
                  }
                </h3>
              )}

            </div>

            <div className="tsp-header-right">

              <div className="tsp-icra-header-btns">

                <button
                  className={`tsp-icra-header-btn${
                    myStatus ===
                    "gozlenir"
                      ? " icra"
                      : " passiv"
                  }`}
                  onClick={() => {
                    if (
                      myStatus ===
                      "gozlenir"
                    ) {
                      setIcraModalTip(
                        "icra",
                      );

                      setIcraModal(
                        true,
                      );
                    }
                  }}
                >
                  İcraya götür
                </button>

                <button
                  className={`tsp-icra-header-btn${
                    canMarkTaskComplete ? " tamamla" : " done"
                  }`}
                  onClick={() => {
                    if (canMarkTaskComplete) {
                      setIcraModalTip(
                        "tamamla",
                      );

                      setIcraModal(
                        true,
                      );
                    }
                  }}
                >
                  <FaCheckDouble /> Tamamladım
                </button>

              </div>

              <span
                className={`tsp-star${
                  task.tecili
                    ? " aktiv"
                    : ""
                } disabled`}
              >
                {task.tecili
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
                        yeniSubTask
                      }
                      onChange={(e) =>
                        setYeniSubTask(
                          e.target
                            .value,
                        )
                      }
                      onKeyDown={
                        handleAddSubTask
                      }
                    />

                  </div>

                  {subs.length >
                    0 && (
                    <div className="tsp-sub-list">

                      {subs.map(
                        (sub) => (
                          <div
                            key={
                              sub.id
                            }
                            className={`tsp-sub-item${
                              sub.tamamlanib
                                ? " done"
                                : ""
                            }`}
                          >

                            <div
                              className="tsp-sub-check disabled">

                              {sub.tamamlanib ? (
                                <FaCheckCircle className="tsp-sub-check-icon done" />
                              ) : (
                                <FaRegCircle className="tsp-sub-check-icon" />
                              )}

                            </div>

                            {sub.tamamlanib &&
                              sub.tamamlayanAd && (
                                <span className="tsp-sub-completed-by">
                                  {
                                    sub.tamamlayanAd
                                  }
                                </span>
                              )}

                            <div className="tsp-sub-title-group">
                              {editingSubTaskId === sub.id ? (
                                <input
                                  className="tsp-sub-edit-input"
                                  value={editingSubTaskTitle}
                                  onChange={(e) => setEditingSubTaskTitle(e.target.value)}
                                  onBlur={saveSubTaskTitle}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") saveSubTaskTitle();
                                    if (e.key === "Escape") {
                                      setEditingSubTaskId(null);
                                      setEditingSubTaskTitle("");
                                    }
                                  }}
                                  autoFocus
                                />
                              ) : (
                                <span className={`tsp-sub-ad${sub.tamamlanib ? " done" : ""}`}>
                                  {sub.ad}
                                </span>
                              )}
                              {getSubTaskAssignees(sub).length > 0 && (
                                <span
                                  className="tsp-sub-assignee-name"
                                  title={getSubTaskAssigneeNames(sub)}
                                >
                                  {getSubTaskAssigneeInitials(sub)}
                                </span>
                              )}
                            </div>

                            {renderSubTaskApprovalControls(sub)}

                            {isOwner &&
                              editingSubTaskId !==
                                sub.id && (
                              <FaPencilAlt
                                className="tsp-sub-edit"
                                onClick={() =>
                                  startEditingSubTask(
                                    sub,
                                  )
                                }
                              />
                            )}

                            {isOwner ? (
                              <details className="tsp-sub-assignee-dropdown">
                                <summary
                                  className="tsp-sub-assignee"
                                  title={getSubTaskAssignees(sub).map(a => a.ad).join(", ") || "İcraçı seç"}
                                >
                                  {getSubTaskAssignees(sub).length
                                    ? `${getSubTaskAssignees(sub).length} icraçı`
                                    : "İcraçı seç"}
                                </summary>
                                <div className="tsp-sub-assignee-options">
                                  {people
                                    .filter(person => person.id && !person.melumat)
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
                                          <span>{person.adSoyad}</span>
                                        </label>
                                      );
                                    })}
                                  <button
                                    type="button"
                                    className="tsp-sub-assignee-save"
                                    onClick={() =>
                                      assignSubTask(
                                        sub.id,
                                        getSubTaskAssigneeIds(sub),
                                      )
                                    }
                                  >
                                    Yadda saxla
                                  </button>
                                </div>
                              </details>
                            ) : null}

                            <FaTimes
                              className="tsp-sub-del"
                              onClick={() =>
                                deleteSubTask(
                                  sub.id,
                                )
                              }
                            />

                          </div>
                        ),
                      )}

                    </div>
                  )}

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
                              .nezaretci && (
                              <span className="tsp-nezaretci-n">
                                N
                              </span>
                            )}

                            <span className="tsp-icraci-ad">
                              {
                                s.adSoyad
                              }
                            </span>

                            <FaTimes
                              className="tsp-icraci-sil"
                              onClick={() =>
                                onUpdateTask(
                                  {
                                    ...task,
                                    secilmisShexsler:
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
                        Son tarix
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

                    {(task.fayllar ||
                      []).length >
                      0 && (
                      <div className="tsp-files">

                        {(
                          task.fayllar ||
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
                    placeholder="Qeyd əlavə et..."
                    value={
                      qeyd
                    }
                    onChange={(e) =>
                      setQeyd(
                        e.target
                          .value,
                      )
                    }
                    onBlur={
                      handleQeydSave
                    }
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

                          const bolmeAd =
                            getBolmeName(
                              u.bolmeId,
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
                                toggleIcraci(u)
                              }
                            >

                              <div className="tsp-user-card-sm-avatar">
                                {u.adSoyad
                                  .charAt(
                                    0,
                                  )
                                  .toUpperCase()}
                              </div>

                              <div className="tsp-user-card-sm-info">

                                <span className="tsp-user-card-sm-name">
                                  {
                                    u.adSoyad
                                  }
                                </span>

                                <span className="tsp-user-card-sm-meta">
                                  {
                                    getRoleDisplayName(u.rol)
                                  }

                                  {u.rutbe
                                    ? ` • ${u.rutbe}`
                                    : ""}

                                  {bolmeAd
                                    ? ` • ${bolmeAd}`
                                    : ""}
                                </span>

                              </div>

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
                  task.tarix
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
    isIcraci &&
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

          {renderIcraModal()}

          <div className="tsp-header">

            <div className="tsp-header-left">

              <div className="tsp-checkbox">
                <FaRegCircle className="tsp-check-icon" />
              </div>

              <h3 className="tsp-name">
                {
                  task.tapsirigAdi
                }
              </h3>

            </div>

            <div className="tsp-header-right">

              <div className="tsp-icra-header-btns">

                <button
                  className={`tsp-icra-header-btn${
                    myStatus ===
                    "gozlenir"
                      ? " icra"
                      : " passiv"
                  }`}
                  onClick={() => {
                    if (
                      myStatus ===
                      "gozlenir"
                    ) {
                      setIcraModalTip(
                        "icra",
                      );

                      setIcraModal(
                        true,
                      );
                    }
                  }}
                >
                  İcraya götür
                </button>

                <button
                  className={`tsp-icra-header-btn${
                    canMarkTaskComplete ? " tamamla" : " done"
                  }`}
                  onClick={() => {
                    if (canMarkTaskComplete) {
                      setIcraModalTip(
                        "tamamla",
                      );

                      setIcraModal(
                        true,
                      );
                    }
                  }}
                >
                  <FaCheckDouble /> Tamamladım
                </button>

              </div>

              <span
                className={`tsp-star${
                  task.tecili
                    ? " aktiv"
                    : ""
                } disabled`}
              >
                {task.tecili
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

                {subs.length >
                  0 && (
                  <div className="tsp-section">

                    <div className="tsp-section-header">
                      <span>
                        📋 Alt tapşırıqlar
                      </span>
                    </div>

                    <div className="tsp-sub-list">

                      {subs.map(
                        (sub) => {

                          const mine =
                            isMySubTask(
                              sub,
                            );

                          const hasAssignee =
                            !!(
                              sub.icraciId ||
                              sub.icraciLogin ||
                              sub.icraciAd
                            );

                          return (
                            <div
                              key={
                                sub.id
                              }
                              className={`tsp-sub-item${
                                sub.tamamlanib
                                  ? " done"
                                  : ""
                              }${
                                mine
                                  ? " mine"
                                  : hasAssignee
                                  ? " not-mine"
                                  : " unassigned"
                              }`}
                            >

                              <div
                                className="tsp-sub-check disabled">

                                {sub.tamamlanib ? (
                                  <FaCheckCircle className="tsp-sub-check-icon done" />
                                ) : (
                                  <FaRegCircle className="tsp-sub-check-icon" />
                                )}

                              </div>

                              {sub.tamamlanib &&
                                sub.tamamlayanAd && (
                                  <span className="tsp-sub-completed-by">
                                    {
                                      sub.tamamlayanAd
                                    }
                                  </span>
                                )}

                              <span
                                className={`tsp-sub-ad${
                                  sub.tamamlanib
                                    ? " done"
                                    : ""
                                }`}
                              >
                                {
                                  sub.ad
                                }
                              </span>

                              {mine ? (
                                <span className="tsp-sub-owner-badge mine">
                                  ✓ Sənə aiddir
                                </span>
                              ) : hasAssignee ? (
                                <span className="tsp-sub-owner-badge other">
                                  Sənə aid deyil
                                </span>
                              ) : (
                                <span className="tsp-sub-owner-badge unassigned">
                                  İcraçı təyin edilməyib
                                </span>
                              )}

                              {renderSubTaskApprovalControls(sub)}

                            </div>
                          );
                        },
                      )}

                    </div>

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

                            <span className="tsp-icraci-ad">
                              {
                                s.adSoyad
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
                        Son tarix
                      </span>
                    </div>

                    <span className="tsp-date-text">
                      {
                        deadline
                      }
                    </span>

                  </div>
                )}

                {(task.fayllar ||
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
                        task.fayllar ||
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

                {task.qeyd && (
                  <div className="tsp-section">

                    <div className="tsp-section-header">
                      <span>
                        📝 Qeyd
                      </span>
                    </div>

                    <p className="tsp-icraci-qeyd">
                      {
                        task.qeyd
                      }
                    </p>

                  </div>
                )}

              </div>

            </div>

            {renderMessages()}

          </div>

          <div className="tsp-footer">

            <div className="tsp-footer-info">
<span>
                Yaranma:{" "}
                {
                  task.tarix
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
            >
              <FaRegCircle className="tsp-check-icon clickable" />
            </div>

            {editingName ? (
              <input
                className="tsp-name-input"
                value={
                  taskName
                }
                onChange={(e) =>
                  setTaskName(
                    e.target
                      .value,
                  )
                }
                onBlur={
                  handleNameSave
                }
                onKeyDown={(e) =>
                  e.key ===
                    "Enter" &&
                  handleNameSave()
                }
                autoFocus
              />
            ) : (
              <h3
                className="tsp-name"
                onClick={() =>
                  setEditingName(
                    true,
                  )
                }
                title="Klikləyib adı dəyişin"
              >
                {
                  task.tapsirigAdi
                }
              </h3>
            )}

          </div>

          <div className="tsp-header-right">

            <span
              className={`tsp-star${
                task.tecili
                  ? " aktiv"
                  : ""
              }`}
              onClick={
                handleTeciliToggle
              }
            >
              {task.tecili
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
                      yeniSubTask
                    }
                    onChange={(e) =>
                      setYeniSubTask(
                        e.target
                          .value,
                      )
                    }
                    onKeyDown={
                      handleAddSubTask
                    }
                  />

                </div>

                {subs.length >
                  0 && (
                  <div className="tsp-sub-list">

                    {subs.map(
                      (sub) => (
                        <div
                          key={
                            sub.id
                          }
                          className={`tsp-sub-item${
                            sub.tamamlanib
                              ? " done"
                              : ""
                          }`}
                        >

                          <div
                            className="tsp-sub-check disabled">

                            {sub.tamamlanib ? (
                              <FaCheckCircle className="tsp-sub-check-icon done" />
                            ) : (
                              <FaRegCircle className="tsp-sub-check-icon" />
                            )}

                          </div>

                          {sub.tamamlanib &&
                            sub.tamamlayanAd && (
                            <span className="tsp-sub-completed-by">
                              {
                                sub.tamamlayanAd
                              }
                            </span>
                          )}

                          <div className="tsp-sub-title-group">
                            {editingSubTaskId === sub.id ? (
                              <input
                                className="tsp-sub-edit-input"
                                value={editingSubTaskTitle}
                                onChange={(e) => setEditingSubTaskTitle(e.target.value)}
                                onBlur={saveSubTaskTitle}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") saveSubTaskTitle();
                                  if (e.key === "Escape") {
                                    setEditingSubTaskId(null);
                                    setEditingSubTaskTitle("");
                                  }
                                }}
                                autoFocus
                              />
                            ) : (
                              <span className={`tsp-sub-ad${sub.tamamlanib ? " done" : ""}`}>
                                {sub.ad}
                              </span>
                            )}
                            {getSubTaskAssignees(sub).length > 0 && (
                              <span
                                className="tsp-sub-assignee-name"
                                title={getSubTaskAssigneeNames(sub)}
                              >
                                {getSubTaskAssigneeInitials(sub)}
                              </span>
                            )}
                          </div>

                          {renderSubTaskApprovalControls(sub)}

                          {isOwner &&
                            editingSubTaskId !==
                              sub.id && (
                              <FaPencilAlt
                                className="tsp-sub-edit"
                                onClick={() =>
                                  startEditingSubTask(
                                    sub,
                                  )
                                }
                              />
                            )}

                          {isOwner ? (
                            <details className="tsp-sub-assignee-dropdown">
                              <summary
                                className="tsp-sub-assignee"
                                title={getSubTaskAssignees(sub).map(a => a.ad).join(", ") || "İcraçı seç"}
                              >
                                {getSubTaskAssignees(sub).length
                                  ? `${getSubTaskAssignees(sub).length} icraçı`
                                  : "İcraçı seç"}
                              </summary>
                              <div className="tsp-sub-assignee-options">
                                {people
                                  .filter(person => person.id && !person.melumat)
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
                                        <span>{person.adSoyad}</span>
                                      </label>
                                    );
                                  })}
                                <button
                                  type="button"
                                  className="tsp-sub-assignee-save"
                                  onClick={() =>
                                    assignSubTask(
                                      sub.id,
                                      getSubTaskAssigneeIds(sub),
                                    )
                                  }
                                >
                                  Yadda saxla
                                </button>
                              </div>
                            </details>
                          ) : null}

                          <FaTimes
                            className="tsp-sub-del"
                            onClick={() =>
                              deleteSubTask(
                                sub.id,
                              )
                            }
                          />

                        </div>
                      ),
                    )}

                  </div>
                )}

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
                              .nezaretci
                              ? " nezaretci"
                              : ""
                          }`}
                        >

                          {(s as any)
                            .nezaretci && (
                            <span className="tsp-nezaretci-n">
                              N
                            </span>
                          )}

                          <span
                            className="tsp-icraci-ad"
                            onClick={() => {
                              const isNezaretciNow =
                                (s as any)
                                  .nezaretci;

                              const updated =
                                people.map(
                                  (x) =>
                                    x.login ===
                                    s.login
                                      ? {
                                          ...x,
                                          nezaretci:
                                            !isNezaretciNow,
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
                                        .nezaretci,
                                  ),
                                  ...updated.filter(
                                    (x) =>
                                      !(
                                        x as any
                                      )
                                        .nezaretci,
                                  ),
                                ];

                              onUpdateTask({
                                ...task,
                                secilmisShexsler:
                                  sorted,
                              });
                            }}
                            title={
                              (s as any)
                                .nezaretci
                                ? "Nəzarətçilikdən çıxart"
                                : "Nəzarətçi təyin et"
                            }
                          >
                            {
                              s.adSoyad
                            }
                          </span>

                          <FaTimes
                            className="tsp-icraci-sil"
                            onClick={() =>
                              onUpdateTask(
                                {
                                  ...task,
                                  secilmisShexsler:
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
                      Son tarix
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

                  {(task.fayllar ||
                    []).length >
                    0 && (
                    <div className="tsp-files">

                      {(
                        task.fayllar ||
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
                  placeholder="Qeyd əlavə et..."
                  value={
                    qeyd
                  }
                  onChange={(e) =>
                    setQeyd(
                      e.target
                        .value,
                    )
                  }
                  onBlur={
                    handleQeydSave
                  }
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

                        const bolmeAd =
                          getBolmeName(
                            u.bolmeId,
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
                              toggleIcraci(u)
                            }
                          >

                            <div className="tsp-user-card-sm-avatar">
                              {u.adSoyad
                                .charAt(
                                  0,
                                )
                                .toUpperCase()}
                            </div>

                            <div className="tsp-user-card-sm-info">

                              <span className="tsp-user-card-sm-name">
                                {
                                  u.adSoyad
                                }
                              </span>

                              <span className="tsp-user-card-sm-meta">
                                {
                                  getRoleDisplayName(u.rol)
                                }

                                {u.rutbe
                                  ? ` • ${u.rutbe}`
                                  : ""}

                                {bolmeAd
                                  ? ` • ${bolmeAd}`
                                  : ""}
                              </span>

                            </div>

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
                task.tarix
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
