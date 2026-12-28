
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  FaPlus,
  FaRegCircle,
  FaCheckCircle,
  FaTrash,
  FaCircle,
  FaSearch,
  FaEllipsisV,
  FaTasks,
  FaPrint,
  FaSortAmountDown,
  FaEnvelope,
  FaChevronRight,
  FaMoon,
  FaSun,
  FaCheck,
  FaTimes,
  FaSignOutAlt,
  FaRegCalendarAlt,
  FaUser,
  FaLock,
  FaFileExcel,
  FaImage,
  FaComment,
  FaRegComment,
} from "react-icons/fa";

import Sidebar from "../Sidebar/Sidebar";
import TaskModal from "../TaskModal/TaskModal";
import type { NewTask } from "../TaskModal/TaskModal";
import TaskSidePanel from "../shared/TaskSidePanel";
import NotificationCenter from "../shared/NotificationCenter";
import InstitutionAdminPanel from "../InstitutionAdminPanel/InstitutionAdminPanel";
import DepartmentAdminPanel from "../DepartmentAdminPanel/DepartmentAdminPanel";
import SuperAdminPanel from "../SuperAdminPanel/SuperAdminPanel";
import type { User as PanelUser } from "../../services/dataService";
import NoteDetailModal from "../TaskDetailModal/NoteDetailModal";
import AnnouncementNotice from "./AnnouncementNotice";
import { addLog } from "../shared/logHelper";
import "./Dashboard.css";
import { tasksAPI, taskFavoritesAPI, notesAPI, getRoleDisplayName } from "../../services/api";
import { appAlert } from "../../services/dialogService";
import {
  onRealtimeEvent,
  onRealtimeReconnect,
  type TaskChangedPayload,
} from "../../services/realtime";

interface User {
  login: string;
  password: string;
  role: string;
  fullName: string;
  companyId?: string;
  departmentId?: string;
}

interface DashboardProps {
  currentUser: User;
  onLogout: () => void;
}

interface Note {
  id: string;
  text: string;
  details: string;
  isCompleted: boolean;
  createdAt: string;
  isDateEnabled?: boolean;
  isTimeEnabled?: boolean;
  date?: string;
  time?: string;
}

type BackgroundTheme = string;

interface ThemeDef {
  id: BackgroundTheme;
  label: string;
  group: "gradient" | "photo";
  css: string;
}

type SortOption = "default" | "title" | "deadline" | "created";

const THEMES: ThemeDef[] = [
  {
    id: "blue",
    label: "Mavi (default)",
    group: "gradient",
    css:
      "radial-gradient(ellipse at 15% 10%, rgba(160,185,255,0.55), rgba(160,185,255,0) 55%), " +
      "radial-gradient(ellipse at 90% 90%, rgba(60,80,190,0.55), rgba(60,80,190,0) 55%), " +
      "linear-gradient(160deg, #7f93e6 0%, #6a7fd8 40%, #5468c6 100%)",
  },
  {
    id: "purple",
    label: "Bənövşəyi",
    group: "gradient",
    css:
      "radial-gradient(ellipse at 85% 10%, rgba(215,190,255,0.5), rgba(215,190,255,0) 55%), " +
      "radial-gradient(ellipse at 10% 95%, rgba(90,55,175,0.55), rgba(90,55,175,0) 55%), " +
      "linear-gradient(160deg, #a48ae6 0%, #8e74d6 40%, #7356c2 100%)",
  },
  {
    id: "green",
    label: "Nanə",
    group: "gradient",
    css:
      "radial-gradient(ellipse at 20% 8%, rgba(210,255,225,0.5), rgba(210,255,225,0) 55%), " +
      "radial-gradient(ellipse at 90% 95%, rgba(25,120,95,0.5), rgba(25,120,95,0) 55%), " +
      "linear-gradient(160deg, #6fc99e 0%, #4fb98a 40%, #3a9e72 100%)",
  },
  {
    id: "sunset",
    label: "Gün batımı",
    group: "gradient",
    css:
      "radial-gradient(circle at 72% 28%, rgba(255,226,160,0.9) 0, rgba(255,200,130,0.45) 10%, rgba(255,200,130,0) 30%), " +
      "linear-gradient(180deg, #ff9a6b 0%, #e4627a 48%, #6a3f8f 100%)",
  },
  {
    id: "ember",
    label: "Közərti",
    group: "gradient",
    css:
      "radial-gradient(ellipse at 15% 10%, rgba(255,215,150,0.55), rgba(255,215,150,0) 55%), " +
      "radial-gradient(ellipse at 90% 95%, rgba(160,35,70,0.55), rgba(160,35,70,0) 55%), " +
      "linear-gradient(160deg, #f2a26a 0%, #e0695a 50%, #b73a5a 100%)",
  },
  {
    id: "candy",
    label: "Şirniyyat",
    group: "gradient",
    css:
      "radial-gradient(ellipse at 80% 10%, rgba(255,230,245,0.5), rgba(255,230,245,0) 55%), " +
      "radial-gradient(ellipse at 10% 90%, rgba(120,90,220,0.5), rgba(120,90,220,0) 55%), " +
      "linear-gradient(160deg, #f59ac8 0%, #dc6fb0 45%, #9a6be0 100%)",
  },
  {
    id: "aurora",
    label: "Şimal işığı",
    group: "gradient",
    css:
      "radial-gradient(ellipse at 20% 32%, rgba(80,255,190,0.55), rgba(80,255,190,0) 52%), " +
      "radial-gradient(ellipse at 82% 18%, rgba(170,110,255,0.55), rgba(170,110,255,0) 52%), " +
      "linear-gradient(180deg, #0f2a4a 0%, #14213d 60%, #0b1224 100%)",
  },
  {
    id: "lavender",
    label: "Lavanda",
    group: "gradient",
    css:
      "radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.35), rgba(255,255,255,0) 55%), " +
      "linear-gradient(170deg, #b9a2ee 0%, #8f77dc 50%, #5f4bb0 100%)",
  },
  {
    id: "sakura",
    label: "Sakura",
    group: "gradient",
    css:
      "radial-gradient(circle at 80% 18%, rgba(255,255,255,0.5), rgba(255,255,255,0) 42%), " +
      "linear-gradient(160deg, #f6a9c6 0%, #e57ca6 50%, #b84f86 100%)",
  },
  {
    id: "dark",
    label: "Gecə yarısı",
    group: "gradient",
    css:
      "radial-gradient(ellipse at 85% 8%, rgba(110,125,210,0.35), rgba(110,125,210,0) 55%), " +
      "linear-gradient(160deg, #3a3f55 0%, #2a2f42 40%, #1d2130 100%)",
  },
  {
    id: "ocean",
    label: "Okean",
    group: "photo",
    css:
      "radial-gradient(ellipse at 15% 0%, rgba(255,255,255,0.38), rgba(255,255,255,0) 55%), " +
      "linear-gradient(180deg, #5ec6e8 0%, #2a8fc9 50%, #0f4c81 100%)",
  },
  {
    id: "forest",
    label: "Meşə",
    group: "photo",
    css:
      "radial-gradient(ellipse at 82% 8%, rgba(230,255,205,0.45), rgba(230,255,205,0) 48%), " +
      "linear-gradient(170deg, #7fcf8b 0%, #3f9a63 50%, #1d5a45 100%)",
  },
  {
    id: "mountains",
    label: "Dağlar",
    group: "photo",
    css:
      "linear-gradient(180deg, rgba(40,60,110,0) 55%, rgba(30,45,95,0.6) 100%), " +
      "radial-gradient(ellipse at 50% 0%, rgba(255,222,170,0.85), rgba(255,222,170,0) 62%), " +
      "linear-gradient(180deg, #8fb4e8 0%, #6b8fd0 50%, #3b4f8f 100%)",
  },
  {
    id: "desert",
    label: "Səhra",
    group: "photo",
    css:
      "radial-gradient(circle at 24% 16%, rgba(255,240,190,0.9) 0, rgba(255,240,190,0) 26%), " +
      "linear-gradient(180deg, #f1b46c 0%, #dd8656 55%, #a24f3d 100%)",
  },
  {
    id: "night",
    label: "Ulduzlu gecə",
    group: "photo",
    css:
      "radial-gradient(1.5px 1.5px at 20% 30%, #fff 50%, transparent 52%), " +
      "radial-gradient(1px 1px at 60% 18%, #fff 50%, transparent 52%), " +
      "radial-gradient(1.5px 1.5px at 82% 58%, #fff 50%, transparent 52%), " +
      "radial-gradient(1px 1px at 36% 72%, #fff 50%, transparent 52%), " +
      "radial-gradient(1px 1px at 70% 84%, #fff 50%, transparent 52%), " +
      "linear-gradient(180deg, #1b1f4b 0%, #2b2f6b 50%, #4a3b78 100%)",
  },
  {
    id: "tropic",
    label: "Tropik",
    group: "photo",
    css:
      "radial-gradient(circle at 85% 12%, rgba(255,240,150,0.7), rgba(255,240,150,0) 30%), " +
      "linear-gradient(160deg, #38d6b0 0%, #1fa8a8 50%, #1a6f98 100%)",
  },
  {
    id: "dusk",
    label: "Şəhər alatoranı",
    group: "photo",
    css:
      "linear-gradient(180deg, rgba(20,15,50,0) 50%, rgba(20,15,50,0.55) 100%), " +
      "radial-gradient(ellipse at 50% 100%, rgba(255,140,120,0.6), rgba(255,140,120,0) 60%), " +
      "linear-gradient(180deg, #5a5fd0 0%, #8b5fbf 55%, #d0648f 100%)",
  },
  {
    id: "lake",
    label: "Göl səhəri",
    group: "photo",
    css:
      "radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.45), rgba(255,255,255,0) 58%), " +
      "linear-gradient(180deg, #86c9c1 0%, #4f9fa3 55%, #2e6f86 100%)",
  },
];

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: "default", label: "Default" },
  { id: "title", label: "Ad (A–Z)" },
  { id: "deadline", label: "Son tarix" },
  { id: "created", label: "Yaradılma vaxtı" },
];

const BG_KEY = "tis_background";
const CUSTOM_BG_KEY = "tis_custom_background_image";
const SORT_KEY = "tis_sort_by";

const formatDate = (d: Date) => {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${d.getFullYear()}`;
};

// İcraçı zənciri — sığan qədər tam ad yanaşı, artıqları +N (ölçüyə görə dinamik)
function TaskPeopleChain({
  people,
  showChain,
}: {
  people: any[];
  showChain: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState<number | null>(null);
  const [unitWidths, setUnitWidths] = useState<number[]>([]);
  const [badgeWidth, setBadgeWidth] = useState(36);
  const peopleKey = people
    .map(
      (s) =>
        `${s.login}:${s.status || ""}:${s._gapBefore ? 1 : 0}:${s._informational ? 1 : 0}:${s._isOriginator ? 1 : 0}:${s.isObserver ? 1 : 0}`,
    )
    .join("|");

  useEffect(() => {
    const el = measureRef.current;
    if (!el) return;
    setUnitWidths(
      Array.from(el.querySelectorAll("[data-unit]")).map(
        (n) => (n as HTMLElement).offsetWidth,
      ),
    );
    const badge = el.querySelector("[data-badge]") as HTMLElement | null;
    if (badge) setBadgeWidth(badge.offsetWidth);
  }, [peopleKey]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setAvailable(el.clientWidth);
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (typeof w === "number") setAvailable(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visibleCount = (() => {
    if (
      available === null ||
      available === 0 ||
      unitWidths.length !== people.length ||
      people.length === 0
    ) {
      return people.length;
    }
    const GAP = 6;
    let used = 0;
    let count = 0;
    for (let i = 0; i < people.length; i++) {
      const unit = unitWidths[i] + (i > 0 ? GAP : 0);
      const reserveBadge = i < people.length - 1 ? GAP + badgeWidth : 0;
      if (count >= 1 && used + unit + reserveBadge > available) break;
      used += unit;
      count++;
    }
    return count;
  })();

  const renderArrow = (s: any) =>
    s._gapBefore ? (
      <svg
        className="icraci-chain-arrow long-arrow"
        viewBox="0 0 40 14"
        aria-hidden="true"
        focusable="false"
      >
        <line x1="1" y1="7" x2="37" y2="7" />
        <polyline points="32,2.5 37.5,7 32,11.5" />
      </svg>
    ) : (
      <svg
        className="icraci-chain-arrow short-arrow"
        viewBox="0 0 18 14"
        aria-hidden="true"
        focusable="false"
      >
        <line x1="1" y1="7" x2="15" y2="7" />
        <polyline points="11,2.5 15.5,7 11,11.5" />
      </svg>
    );

  const renderChip = (s: any) => (
    <span
      className={`task-icraci-chip status-${
        s.status || "gozlenir"
      }${s._informational ? " informational" : ""}${s._isOriginator ? " originator" : ""}`}
      title={`${s.fullName}${
        s._informational ? " (informativ)" : ""
      }${s.isObserver ? " (nəzarətçi)" : ""}`}
    >
      <span className="icraci-name">{s.fullName}</span>
      {s.isObserver && <span className="nezaretci-n">N</span>}
    </span>
  );

  const renderUnit = (s: any, i: number) => (
    <span className="people-unit" key={s.login} data-unit>
      {showChain && i > 0 && renderArrow(s)}
      {renderChip(s)}
    </span>
  );

  return (
    <div
      className="task-people"
      title="Hazırda icra edənlər"
      ref={containerRef}
    >
      {people.slice(0, visibleCount).map(renderUnit)}
      {visibleCount < people.length && (
        <span
          className="icraci-more"
          title={people.slice(visibleCount).map((s) => s.fullName).join(", ")}
        >
          +{people.length - visibleCount}
        </span>
      )}
      <div className="people-measure" ref={measureRef} aria-hidden="true">
        {people.map(renderUnit)}
        <span className="icraci-more" data-badge>
          +{Math.max(people.length - 1, 1)}
        </span>
      </div>
    </div>
  );
}

function Dashboard({
  currentUser,
  onLogout,
}: DashboardProps) {
  // Müəssisə rəhbəri (Admin rolu) tapşırığı dərhal tamamlayır — sual/validasiya yoxdur.
  const isDirectCompleter = currentUser.role === "Admin";

  const [activePage, setActivePage] = useState<
    | "tasks"
    | "notes"
    | "ayarlar"
    | "bolmeler"
    | "users"
    | "performans"
    | "elanlar"
    | "companies"
    | "aktivlik"
  >("tasks");

  const [newLogin, setNewLogin] = useState("");
  const [currentPasswordForLogin, setCurrentPasswordForLogin] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");

  const [settingsError, setSettingsError] = useState("");
  const [settingsSuccess, setSettingsSuccess] = useState("");

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [myTasks, setMyTasks] = useState<NewTask[]>([]);
  const [sidePanelTask, setSidePanelTask] = useState<NewTask | null>(null);
  const [favoriteTaskIds, setFavoriteTaskIds] = useState<string[]>([]);

  const [completedOpen, setCompletedOpen] = useState(false);
  const [checkingTaskId, setCheckingTaskId] = useState<string | null>(null);

  const [notes, setNotes] = useState<Note[]>([]);
  const [newNoteText, setNewNoteText] = useState("");
  const [isCompletedNotesOpen, setIsCompletedNotesOpen] = useState(false);

  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isNoteDetailOpen, setIsNoteDetailOpen] = useState(false);
  const [fadingNoteId, setFadingNoteId] = useState<string | null>(null);

  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [completedSearch, setCompletedSearch] = useState("");

  const [flashTaskIds, setFlashTaskIds] = useState<Set<string>>(
    new Set(),
  );

  const prevTaskIdsRef = useRef<Set<string>>(new Set());

  const [isInlineAdd, setIsInlineAdd] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem("tis_dark_mode") === "true";
  });

  useEffect(() => {
    localStorage.setItem("tis_dark_mode", String(darkMode));
    document.body.classList.toggle("dark-mode", darkMode);
  }, [darkMode]);

  // Sidebar starts collapsed by default. Narrow widths (<960 px) also force
  // the compact rail so the main workspace isn't squeezed by the 260 px
  // column; on wider screens resize must not override the user's manual
  // choice (the expand-edge button still toggles it freely).
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 960) {
        setIsSidebarCollapsed(true);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const [customBackground, setCustomBackground] = useState(
    () => localStorage.getItem(CUSTOM_BG_KEY) || "",
  );
  const [backgroundImageError, setBackgroundImageError] = useState("");
  const backgroundImageInputRef = useRef<HTMLInputElement>(null);

  const [background, setBackground] = useState<BackgroundTheme>(() => {
    const saved = localStorage.getItem(BG_KEY);

    if (saved === "custom" && localStorage.getItem(CUSTOM_BG_KEY)) {
      return "custom";
    }
    return THEMES.some((t) => t.id === saved)
      ? (saved as BackgroundTheme)
      : "blue";
  });

  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isThemeMenuOpen) return;

    const handler = (e: MouseEvent) => {
      if (
        themeMenuRef.current &&
        !themeMenuRef.current.contains(e.target as Node)
      ) {
        setIsThemeMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handler);

    return () => {
      document.removeEventListener("mousedown", handler);
    };
  }, [isThemeMenuOpen]);

  const [sortBy, setSortBy] = useState<SortOption>(() => {
    const saved = localStorage.getItem(SORT_KEY);

    const valid: SortOption[] = [
      "default",
      "title",
      "deadline",
      "created",
    ];

    return valid.includes(saved as SortOption)
      ? (saved as SortOption)
      : "default";
  });

  const [isSortSubmenuOpen, setIsSortSubmenuOpen] = useState(false);

  useEffect(() => {
    if (!isThemeMenuOpen) {
      setIsSortSubmenuOpen(false);
    }
  }, [isThemeMenuOpen]);

  const selectBackground = (bg: BackgroundTheme) => {
    setBackground(bg);

    try {
      localStorage.setItem(BG_KEY, bg);
    } catch {}
  };

  const handleBackgroundImageSelected = async (file?: File) => {
    if (!file) return;
    setBackgroundImageError("");
    if (!file.type.startsWith("image/")) {
      setBackgroundImageError("Şəkil faylı seçin.");
      return;
    }

    try {
      const source = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Şəkli oxumaq olmadı."));
        reader.readAsDataURL(file);
      });
      let storedImage = source;
      if (file.size > 1.5 * 1024 * 1024) {
      const image = new Image();
      image.src = source;
      await image.decode();

      const maxDimension = 2560;
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Şəkli hazırlamaq mümkün olmadı.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      storedImage = canvas.toDataURL("image/jpeg", 0.94);
      }

      localStorage.setItem(CUSTOM_BG_KEY, storedImage);
      setCustomBackground(storedImage);
      selectBackground("custom");
    } catch {
      setBackgroundImageError("Şəkil yadda saxlanmadı. Daha kiçik şəkil seçin.");
    }
  };

  const removeCustomBackground = () => {
    localStorage.removeItem(CUSTOM_BG_KEY);
    setCustomBackground("");
    setBackgroundImageError("");
    if (background === "custom") selectBackground("blue");
  };

  const selectSort = (opt: SortOption) => {
    setSortBy(opt);

    try {
      localStorage.setItem(SORT_KEY, opt);
    } catch {}

    setIsSortSubmenuOpen(false);
  };

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  useEffect(() => {
    if (!isLogoutModalOpen) return;

    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsLogoutModalOpen(false);
      }
    };

    document.addEventListener("keydown", keyHandler);

    return () => {
      document.removeEventListener("keydown", keyHandler);
    };
  }, [isLogoutModalOpen]);

  const logoutBypassRef = useRef(false);

  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [emailInput, setEmailInput] = useState("");

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    task: NewTask;
  } | null>(null);

  useEffect(() => {
    if (!contextMenu) return;

    const closeHandler = () => setContextMenu(null);

    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setContextMenu(null);
      }
    };

    document.addEventListener("mousedown", closeHandler);
    document.addEventListener("scroll", closeHandler, true);
    document.addEventListener("keydown", keyHandler);

    return () => {
      document.removeEventListener("mousedown", closeHandler);
      document.removeEventListener("scroll", closeHandler, true);
      document.removeEventListener("keydown", keyHandler);
    };
  }, [contextMenu]);

  const addFlash = (ids: string[]) => {
    if (ids.length === 0) return;

    // Flash avtomatik sönmür — task açılana qədər qalır
    // (silinmə openTask-də removeFlash ilə edilir).
    setFlashTaskIds((prev) => new Set([...prev, ...ids]));
  };

  const removeFlash = (id: string) => {
    setFlashTaskIds((prev) => {
      const next = new Set(prev);

      next.delete(id);

      return next;
    });
  };

  const loadMyTasks = async () => {
    try {
      const all: NewTask[] = await tasksAPI.getAll();

      const mine = (all || []).filter((task: NewTask) => {
        const assignedToMe = task.assignees.some(
          (s: any) => s.login === currentUser.login,
        );

        const createdByMe =
          task.creatorLogin === currentUser.login;

        const isObserver = task.assignees.some(
          (s: any) =>
            s.login === currentUser.login && s.isObserver,
        );

        return assignedToMe || createdByMe || isObserver;
      });

      // Eyni task id siyahıda təkrarlanmasın.
      const dedupedMine = mine.filter(
        (task, index, arr) =>
          arr.findIndex((t) => t.id === task.id) === index,
      );

      const isFirstLoad =
        prevTaskIdsRef.current.size === 0;

      const newIds = dedupedMine
        .filter(
          (t) =>
            !prevTaskIdsRef.current.has(t.id) &&
            t.creatorLogin !== currentUser.login,
        )
        .map((t) => t.id);

      prevTaskIdsRef.current = new Set(
        dedupedMine.map((t) => t.id),
      );

      setMyTasks(dedupedMine);

      if (!isFirstLoad && newIds.length > 0) {
        addFlash(newIds);
      }

      /*
       * Əgər side panel açıqdırsa və serverdən gələn task
       * həmin taskdırsa, onu da yenilə.
       *
       * Bu vacibdir ki, alt tapşırığın oxumamış bildirişi
       * serverdən gəldikdə paneldə də məlumat aktual qalsın.
       */
      setSidePanelTask((current) => {
        if (!current) return current;

        const fresh = dedupedMine.find(
          (t) => t.id === current.id,
        );

        return fresh || current;
      });
    } catch {
      setMyTasks([]);
    }
  };

  useEffect(() => {
    loadMyTasks();

    notesAPI
      .getAll(currentUser.login)
      .then((data) => setNotes(data || []))
      .catch(() => setNotes([]));
  }, [currentUser.login]);

  // Realtime: server task dəyişdiyini push edəndə siyahını təzələyirik.
  // loadMyTasks açıq side panel-in task-ını da server versiyası ilə
  // yenilədiyi üçün panel artıq polling blokuna ehtiyac duymur.
  useEffect(() => {
    const offTask = onRealtimeEvent("TaskChanged", (payload: TaskChangedPayload) => {
      // Yeni verilən/yönləndirilən task həmin adamın siyahısında flash etsin.
      // Yönləndirmədə task artıq siyahıda ola bilər (id köhnədir), ona görə
      // flash yalnız yeni ID üçün deyil, birbaşa bu hadisə ilə tetiklənir.
      if (
        payload?.taskId &&
        (payload.action === "created" ||
          payload.action === "assigned" ||
          payload.action === "delegated")
      ) {
        addFlash([payload.taskId]);
      }
      void loadMyTasks();
    });
    const offReconnect = onRealtimeReconnect(() => {
      void loadMyTasks();
    });

    return () => {
      offTask();
      offReconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser.login]);

  const handleQuickAddTask = async (
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (
      e.key === "Enter" &&
      newTaskTitle.trim()
    ) {
      const newTask: NewTask = {
        id: Date.now().toString(),
        title: newTaskTitle.trim(),
        note: "",
        creatorName: currentUser.fullName,
        creatorLogin: currentUser.login,
        assignees: [],
        deadline: "",
        files: [],
        createdAt: new Date().toISOString(),
        isCompleted: false,
      };

      try {
        const finalTask =
          await tasksAPI.create(newTask);

        setMyTasks((prev) =>
          prev.some((t) => t.id === finalTask.id)
            ? prev.map((t) => (t.id === finalTask.id ? finalTask : t))
            : [...prev, finalTask],
        );

        prevTaskIdsRef.current.add(
          finalTask.id,
        );
      } catch (error) {
        void appAlert(
          error instanceof Error
            ? error.message
            : "Tapşırıq yaradılmadı.",
        );
        return;
      }

      addLog(
        "task_created",
        currentUser.fullName,
        currentUser.login,
        `"${newTask.title}" tapşırığını yaratdı`,
      );

      setNewTaskTitle("");
    }
  };

  const handleSaveTask = async (
    task: NewTask,
  ) => {
    try {
      const finalTask =
        await tasksAPI.create(task);

      setMyTasks((prev) =>
        prev.some((t) => t.id === finalTask.id)
          ? prev.map((t) => (t.id === finalTask.id ? finalTask : t))
          : [...prev, finalTask],
      );

      prevTaskIdsRef.current.add(
        finalTask.id,
      );
    } catch (error) {
      void appAlert(
        error instanceof Error
          ? error.message
          : "Tapşırıq yaradılmadı.",
      );
      return;
    }

    addLog(
      "task_created",
      currentUser.fullName,
      currentUser.login,
      `"${task.title}" tapşırığını yaratdı`,
    );
  };

  const getSubTaskTitle = (x: any): string =>
    x?.title ??
    x?.name ??
    "Alt tapşırıq";

  /*
   * Yaradıcı taskı açanda ona aid oxunmamış
   * alt tapşırıq bildirişlərini silir.
   */
  const clearSubNotifs = (
    task: NewTask,
  ): NewTask => {
    const subs: any[] =
      (task as any).subTasks || [];

    const has = subs.some((x) =>
      Array.isArray(x.unreadByLogins) &&
      x.unreadByLogins.includes(
        currentUser.login,
      ),
    );

    if (!has) {
      return task;
    }

    return {
      ...task,
      subTasks: subs.map(
        (x) => ({
          ...x,
          unreadByLogins:
            Array.isArray(
              x.unreadByLogins,
            )
              ? x.unreadByLogins.filter(
                  (l: string) =>
                    l !==
                    currentUser.login,
                )
              : [],
        }),
      ),
    } as NewTask;
  };

  /*
   * Alt tapşırıq tamamlandıqda yaradıcıya
   * oxunmamış bildiriş qoyur.
   *
   * Burada Set istifadə olunur ki:
   * - eyni login 2 dəfə yazılmasın;
   * - mövcud oxumamış istifadəçilər itməsin;
   * - oxumamislar sahəsi undefined olsa belə
   *   xəta yaranmasın.
   */
  const addCreatorSubtaskNotification = (
    task: NewTask,
  ): NewTask => {
    const subs: any[] =
      (task as any).subTasks || [];

    if (
      subs.length === 0 ||
      !task.creatorLogin ||
      task.creatorLogin ===
        currentUser.login
    ) {
      return task;
    }

    let changed = false;

    const updatedSubs =
      subs.map((sub: any) => {
        if (!sub?.isCompleted) {
          return sub;
        }

        const existing =
          Array.isArray(
            sub.unreadByLogins,
          )
            ? sub.unreadByLogins
            : [];

        const list =
          new Set<string>(
            existing,
          );

        if (
          !list.has(
            task.creatorLogin!,
          )
        ) {
          list.add(
            task.creatorLogin!,
          );

          changed = true;

          return {
            ...sub,
            unreadByLogins:
              Array.from(list),
          };
        }

        return sub;
      });

    if (!changed) {
      return task;
    }

    return {
      ...task,
      subTasks:
        updatedSubs,
    } as NewTask;
  };

  const openTask = (
    task: NewTask,
  ) => {
    removeFlash(task.id);

    const cleared =
      clearSubNotifs(task);

    if (cleared !== task) {
      handleUpdateTask(
        cleared,
        true,
      );
    } else {
      setSidePanelTask(task);
    }
  };

  useEffect(() => {
    taskFavoritesAPI
      .getMine()
      .then((ids) => setFavoriteTaskIds((ids || []).map(String)))
      .catch(() => setFavoriteTaskIds([]));
  }, [currentUser.login]);

  const toggleTaskFavorite = async (task: NewTask) => {
    if (!task.id) return;
    const taskId = task.id;
    const isFavorite = favoriteTaskIds.includes(taskId);
    setFavoriteTaskIds((prev) =>
      isFavorite ? prev.filter((id) => id !== taskId) : [...prev, taskId],
    );
    try {
      if (isFavorite) await taskFavoritesAPI.remove(taskId);
      else await taskFavoritesAPI.add(taskId);
    } catch {
      setFavoriteTaskIds((prev) =>
        isFavorite ? [...prev, taskId] : prev.filter((id) => id !== taskId),
      );
    }
  };

  const openTaskRef = useRef(openTask);
  useEffect(() => {
    openTaskRef.current = openTask;
  });

  // Bildirişdəki tapşırıq adına klikləyəndə müvafiq tapşırığı açır.
  useEffect(() => {
    const handler = async (event: Event) => {
      const detail = (
        event as CustomEvent<{ taskId?: string; entityType?: string }>
      ).detail;
      const relatedId = detail?.taskId;
      if (!relatedId) return;

      const found =
        myTasks.find((task) => task.id === relatedId) ??
        myTasks.find((task) =>
          task.subTasks?.some((sub) => sub.id === relatedId),
        );
      if (found) {
        openTaskRef.current(found);
        return;
      }

      if (detail?.entityType === "task") {
        try {
          openTaskRef.current(await tasksAPI.getById(relatedId));
        } catch { /* tapşırıq yüklənmədi */ }
      }
    };

    window.addEventListener("tis:open-task", handler);
    return () => window.removeEventListener("tis:open-task", handler);
  }, [myTasks]);

  /*
   * Bütün task update-ləri üçün mərkəzi funksiya.
   *
   * Əsas bildiriş mexanizmi də burada saxlanılır:
   *
   * icraçı alt tapşırığı tamamlayır
   *        ↓
   * tamamlanib = true
   *        ↓
   * task yaradıcısının login-i
   * oxumamislar-a əlavə olunur
   *        ↓
   * backend-ə yazılır
   *        ↓
   * yaradıcı növbəti refresh-də
   * qırmızı yanıb-sönən nöqtəni görür
   */
  const handleUpdateTask = async (
    updatedTask: NewTask,
    openPanel = false,
    persistToApi = true,
  ) => {
    let finalTask =
      addCreatorSubtaskNotification(
        updatedTask,
      );

    setMyTasks((prev) =>
      prev.map((t) =>
        t.id === finalTask.id
          ? finalTask
          : t,
      ),
    );

    if (openPanel) {
      setSidePanelTask(
        finalTask,
      );
    } else if (
      sidePanelTask?.id ===
      finalTask.id
    ) {
      setSidePanelTask(
        finalTask,
      );
    }

    if (!persistToApi) return;

    try {
      await tasksAPI.update(
        finalTask.id,
        finalTask,
      );
    } catch {}
  };

  const handleDeleteTask =
    async (
      taskId: string,
    ) => {
      setMyTasks((prev) =>
        prev.filter(
          (t) =>
            t.id !== taskId,
        ),
      );

      addLog(
        "task_deleted",
        currentUser.fullName,
        currentUser.login,
        "Tapşırıq silindi",
      );

      try {
        await tasksAPI.delete(
          taskId,
        );
      } catch {}
    };

  const handleCheckboxClick = async (
    e: React.MouseEvent,
    task: NewTask,
  ) => {
    e.stopPropagation();
    // Tapşırığı yaradan öz tapşırığını Admin kimi birbaşa təsdiqləyir —
    // icraçının tamamlanmanı təsdiqə göndərməsini gözləməyə ehtiyac yoxdur.
    const canDirectComplete =
      isDirectCompleter || task.creatorLogin === currentUser.login;
    if (
      (!isDirectCompleter && task.creatorLogin !== currentUser.login) ||
      task.isCompleted
    )
      return;

    const hasExecutors = (task.assignees || []).some(
      (assignee) => !assignee.isInformational,
    );
    if (
      !canDirectComplete &&
      hasExecutors &&
      task.completionApprovalStatus !== "AwaitingApproval"
    ) {
      void appAlert("\u0130cra\u00e7\u0131 tamamlanman\u0131 t\u0259sdiq\u0259 g\u00f6nd\u0259rm\u0259lidir.");
      return;
    }

    setCheckingTaskId(task.id);
    try {
      let updatedTask: NewTask;
      if (canDirectComplete) {
        await tasksAPI.complete(task.id, true);
        updatedTask = await tasksAPI.getById(task.id);
      } else if (hasExecutors) {
        updatedTask = await tasksAPI.reviewCompletion(task.id, true);
      } else {
        await tasksAPI.complete(task.id, true);
        updatedTask = {
          ...task,
          isCompleted: true,
          completedAt: new Date().toLocaleDateString("az-AZ"),
          completionApprovalStatus: "Approved",
        };
      }

      setMyTasks((prev) => prev.map((item) => item.id === updatedTask.id ? updatedTask : item));
      setSidePanelTask((current) => current?.id === updatedTask.id ? updatedTask : current);
      addLog(
        "task_completed",
        currentUser.fullName,
        currentUser.login,
        `"${task.title}" tap\u015f\u0131r\u0131\u011f\u0131n\u0131 tamamlad\u0131`,
      );
    } catch (error) {
      void appAlert(error instanceof Error ? error.message : "Tap\u015f\u0131r\u0131q tamamlanmad\u0131.");
    } finally {
      setCheckingTaskId(null);
    }
  };

  // ✓/× işarələri yaradana və tamamlanmanı təhvil verənin birbaşa
  // göndərəninə görünür. Yaradıcının öz hüququ saxlanılır; lakin
  // istifadəçi tapşırığı yaradıcısından doğrudan aldıqda və sonra
  // başqa şəxse yönləndirsə, o yönləndiricinin təyin etdiyi şəxsin
  // tamamlanmasını rədyar etmək hüququnu yoxdur (məs. N.Kərimov
  // → C.Allahverdiyev → Q.Ismayilova zincərində C.Allahverdiyev-də
  // ✓/× görünməməlidir).
  const isDirectRecipientOfCreator = (task: NewTask) =>
    (task.routingHistory ?? []).some(
      (step) =>
        step.fromLogin?.toLowerCase() === task.creatorLogin?.toLowerCase() &&
        step.recipients.some(
          (r) => r.login?.toLowerCase() === currentUser.login?.toLowerCase(),
        ),
    );

  const canReviewTaskCompletion = (task: NewTask) => {
    if (task.completionApprovalStatus !== "AwaitingApproval") return false;
    if (task.creatorLogin === currentUser.login) return true;
    const submittedById = task.completionSubmittedById;
    if (!submittedById) return false;
    if (isDirectRecipientOfCreator(task)) return false;
    return (task.routingHistory ?? []).some(
      (step) =>
        step.fromLogin === currentUser.login &&
        step.recipients.some(
          (r) => r.userId?.toLowerCase() === submittedById.toLowerCase(),
        ),
    );
  };

  const handleTaskCompletionReview = async (
    e: React.MouseEvent,
    task: NewTask,
    approve: boolean,
  ) => {
    e.stopPropagation();
    if (!canReviewTaskCompletion(task)) return;

    setCheckingTaskId(task.id);
    try {
      const updatedTask = await tasksAPI.reviewCompletion(task.id, approve);
      setMyTasks((prev) => prev.map((item) => item.id === updatedTask.id ? updatedTask : item));
      setSidePanelTask((current) => current?.id === updatedTask.id ? updatedTask : current);
    } catch (error) {
      void appAlert(error instanceof Error ? error.message : "Tapşırıq təsdiqlənmədi.");
    } finally {
      setCheckingTaskId(null);
    }
  };

  const handleToggleNote = (
    e: React.MouseEvent,
    id: string,
  ) => {
    e.stopPropagation();

    const note =
      notes.find(
        (n) =>
          n.id === id,
      );

    if (
      !note ||
      note.isCompleted
    ) {
      return;
    }

    setFadingNoteId(
      id,
    );

    setTimeout(() => {
      const updated = {
        ...note,
        isCompleted: true,
      };

      setNotes((prev) =>
        prev.map((n) =>
          n.id === id
            ? updated
            : n,
        ),
      );

      notesAPI
        .update(
          currentUser.login,
          id,
          updated,
        )
        .catch(() => {});

      setFadingNoteId(
        null,
      );
    }, 500);
  };

  const handleAddNote =
    async (
      e: React.KeyboardEvent<HTMLInputElement>,
    ) => {
      if (
        e.key === "Enter" &&
        newNoteText.trim()
      ) {
        const newNote: Note = {
          id:
            Date.now().toString(),
          text:
            newNoteText.trim(),
          details: "",
          isCompleted:
            false,
          createdAt:
            new Date().toLocaleString(
              "az-AZ",
            ),
        };

        try {
          const saved =
            await notesAPI.create(
              currentUser.login,
              newNote,
            );

          setNotes((prev) => [
            saved ||
              newNote,
            ...prev,
          ]);
        } catch {
          setNotes((prev) => [
            newNote,
            ...prev,
          ]);
        }

        setNewNoteText("");
      }
    };

  const handleNoteSave =
    (updatedNote: Note) => {
      setNotes((prev) =>
        prev.map((n) =>
          n.id ===
          updatedNote.id
            ? updatedNote
            : n,
        ),
      );

      notesAPI
        .update(
          currentUser.login,
          updatedNote.id,
          updatedNote,
        )
        .catch(() => {});
    };

  const handleNoteClick =
    (note: Note) => {
      setSelectedNote(
        note,
      );

      setIsNoteDetailOpen(
        true,
      );
    };

  const handleNoteDelete =
    (
      e: React.MouseEvent,
      id: string,
    ) => {
      e.stopPropagation();

      setNotes((prev) =>
        prev.filter(
          (n) =>
            n.id !== id,
        ),
      );

      notesAPI
        .delete(
          currentUser.login,
          id,
        )
        .catch(() => {});
    };

  const getTaskTime =
    (task: NewTask): number => {
      if (task.createdAt) {
        const t =
          new Date(
            task.createdAt,
          ).getTime();

        if (
          !isNaN(t)
        ) {
          return t;
        }
      }

      const idNum =
        Number(
          task.id,
        );

      if (
        !isNaN(idNum)
      ) {
        return idNum;
      }

      return 0;
    };

  const today =
    new Date();

  today.setHours(
    0,
    0,
    0,
    0,
  );

  const tomorrow =
    new Date(today);

  tomorrow.setDate(
    tomorrow.getDate() +
      1,
  );

  const defaultSort =
    (
      a: NewTask,
      b: NewTask,
    ) => {
      if (
        a.isUrgent &&
        !b.isUrgent
      ) {
        return -1;
      }

      if (
        !a.isUrgent &&
        b.isUrgent
      ) {
        return 1;
      }

      if (
        a.isUrgent &&
        b.isUrgent
      ) {
        return (
          getTaskTime(
            b,
          ) -
          getTaskTime(
            a,
          )
        );
      }

      const aEmpty =
        a.assignees
          .length ===
        0;

      const bEmpty =
        b.assignees
          .length ===
        0;

      if (
        aEmpty &&
        !bEmpty
      ) {
        return 1;
      }

      if (
        !aEmpty &&
        bEmpty
      ) {
        return -1;
      }

      if (
        aEmpty &&
        bEmpty
      ) {
        return (
          getTaskTime(
            a,
          ) -
          getTaskTime(
            b,
          )
        );
      }

      const aDate =
        a.deadline
          ? new Date(
              a.deadline,
            )
          : null;

      const bDate =
        b.deadline
          ? new Date(
              b.deadline,
            )
          : null;

      const aDueSoon =
        aDate &&
        aDate <=
          tomorrow;

      const bDueSoon =
        bDate &&
        bDate <=
          tomorrow;

      if (
        aDueSoon &&
        !bDueSoon
      ) {
        return -1;
      }

      if (
        !aDueSoon &&
        bDueSoon
      ) {
        return 1;
      }

      return (
        getTaskTime(
          b,
        ) -
        getTaskTime(
          a,
        )
      );
    };

  // Favorit tapşırıqlar həmişə ən üstdə göstərilir; seçilmiş sıralama
  // yalnız favoritlər və qalan tapşırıqlar qrupu daxilində tətbiq olunur.
  const isFavoriteTask = (task: NewTask) =>
    Boolean(task.id && favoriteTaskIds.includes(task.id));

  const pinFavoritesFirst = (
    sorted: NewTask[],
  ): NewTask[] => [
    ...sorted.filter(isFavoriteTask),
    ...sorted.filter((task) => !isFavoriteTask(task)),
  ];

  const sortTasks =
    (
      list: NewTask[],
    ): NewTask[] => {
      if (
        sortBy ===
        "default"
      ) {
        return pinFavoritesFirst(
          [
            ...list,
          ].sort(
            defaultSort,
          ),
        );
      }

      const copy =
        [...list];

      if (
        sortBy ===
        "title"
      ) {
        copy.sort(
          (a, b) =>
            a.title.localeCompare(
              b.title,
              "az",
            ),
        );
      }

      if (
        sortBy ===
        "deadline"
      ) {
        copy.sort(
          (a, b) => {
            if (
              !a.deadline &&
              !b.deadline
            ) {
              return 0;
            }

            if (
              !a.deadline
            ) {
              return 1;
            }

            if (
              !b.deadline
            ) {
              return -1;
            }

            return a.deadline.localeCompare(
              b.deadline,
            );
          },
        );
      }

      if (
        sortBy ===
        "created"
      ) {
        copy.sort(
          (a, b) =>
            getTaskTime(
              b,
            ) -
            getTaskTime(
              a,
            ),
        );
      }

      return pinFavoritesFirst(copy);
    };

  const matchesTaskSearch = (
    task: NewTask,
    search: string,
    completedMode = false,
  ) => {
    const query = search.trim().toLocaleLowerCase("az-AZ");
    if (!query) return true;

    // Axtarış da görüntü bölgüsünə uyğundur: aktiv siyahıda yalnız aktiv,
    // "Tamamlanmış" siyahısında yalnız icra olunmuş alt tapşırıq adına görə tapılır.
    const pool = (task.subTasks || []).filter((subTask) =>
      completedMode ? subTask.isCompleted : !subTask.isCompleted,
    );

    return (
      task.title.toLocaleLowerCase("az-AZ").includes(query) ||
      pool.some((subTask) =>
        subTask.title.toLocaleLowerCase("az-AZ").includes(query),
      )
    );
  };

  const getSubTaskAssigneeInitials = (subTask: any) => {
    const assignees = Array.isArray(subTask.assignees)
      ? subTask.assignees
      : subTask.assigneeName
        ? [{ name: subTask.assigneeName }]
        : [];

    return assignees
      .map((assignee: any) => {
        const parts = String(assignee.name || assignee.fullName || "")
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        if (!parts.length) return "";
        const first = Array.from(parts[0])[0];
        const last = parts.length > 1
          ? Array.from(parts[parts.length - 1])[0]
          : "";
        return `${first}${last}`.toLocaleUpperCase("az-AZ").split("").join(".") + ".";
      })
      .filter(Boolean)
      .join(", ");
  };

  const myActiveTasks =
    sortTasks(
      myTasks
        .filter(
          (task) =>
            !task.isCompleted,
        )
        .filter((task) => matchesTaskSearch(task, activeSearch)),
    );

  useEffect(() => {
    const unreadCount =
      myActiveTasks.filter(
        (task) =>
          (
            task.unreadByLogins ||
            []
          ).includes(
            currentUser.login,
          ),
      ).length;

    document.title =
      unreadCount > 0
        ? `(${unreadCount}) tis`
        : "tis";
  }, [
    myActiveTasks,
    currentUser.login,
  ]);

  const myCompletedTasks =
    myTasks.filter(
      (task) =>
        task.isCompleted,
    );

  const filteredCompletedTasks =
    sortTasks(
      myCompletedTasks.filter(
        (task) => matchesTaskSearch(task, completedSearch, true),
      ),
    );

  const exportTasksToExcel = () => {
    const exportTasks = [...myActiveTasks, ...filteredCompletedTasks];
    const approvalLabel = (status?: string) => {
      const labels: Record<string, string> = {
        NotSubmitted: "Təqdim edilməyib",
        AwaitingApproval: "Təsdiq gözləyir",
        Returned: "Düzəliş tələb olunur",
        Approved: "Təsdiqlənib",
      };
      return status ? labels[status] || status : "";
    };
    const assigneeStatusLabel = (status?: string) => {
      const labels: Record<string, string> = {
        gozlenir: "Baxılmayıb",
        icrada: "İcradadır",
        tamamlandi: "Tamamlanıb",
      };
      return status ? labels[status] || status : "";
    };
    const dateValue = (value?: string): Date | string => {
      if (!value) return "";
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? value : date;
    };
    const listAssignees = (assignees: any[] = []) =>
      assignees
        .map((person) => {
          const name = person.fullName || person.name || "";
          const status = assigneeStatusLabel(person.status);
          return status ? `${name} (${status})` : name;
        })
        .filter(Boolean)
        .join(", ");

    const taskRows: unknown[][] = [[
      "Tapşırığın nömrəsi", "Tapşırığın adı", "İcra vəziyyəti",
      "Rəhbər təsdiqinin vəziyyəti", "Tapşırığı verən şəxs",
      "İcraçılar və onların vəziyyəti", "Son icra tarixi", "Yaradılma tarixi",
      "Tamamlanma tarixi", "Təcili tapşırıqdır", "Əlavə qeyd",
      "Alt tapşırıqların sayı", "Əlavə edilmiş fayllar",
    ]];
    const subTaskRows: unknown[][] = [[
      "Əsas tapşırığın nömrəsi", "Əsas tapşırığın adı",
      "Alt tapşırığın nömrəsi", "Alt tapşırığın adı",
      "Alt tapşırığın icra vəziyyəti", "Rəhbər təsdiqinin vəziyyəti",
      "Alt tapşırıq icraçıları", "Tamamlayan şəxs",
      "Təqdim edən istifadəçinin nömrəsi", "Təqdimetmə tarixi",
      "Yoxlayan istifadəçinin nömrəsi", "Yoxlama tarixi",
    ]];

    exportTasks.forEach((task) => {
      const people = task.currentAssignees?.length
        ? task.currentAssignees
        : task.assignees || [];
      const completionStatus = task.completionApprovalStatus || "NotSubmitted";
      const status = task.isCompleted || completionStatus === "Approved"
        ? "Tamamlanıb"
        : completionStatus === "AwaitingApproval"
          ? "Tamamlanma üçün rəhbərə təqdim edilib"
          : completionStatus === "Returned"
            ? "Düzəliş tələb olunur"
            : people.some((person) => person.status === "icrada")
              ? "İcradadır"
              : "İcraya başlanmayıb";
      const subtasks = task.subTasks || [];

      taskRows.push([
        task.id,
        task.title,
        status,
        approvalLabel(task.completionApprovalStatus),
        task.creatorName || task.creatorLogin,
        listAssignees(people),
        dateValue(task.deadline),
        dateValue(task.createdAt),
        dateValue(task.completedAt),
        task.isUrgent ? "Bəli" : "Xeyr",
        task.note,
        subtasks.length,
        (task.files || []).map((file) => file.name).join(", "),
      ]);

      subtasks.forEach((subtask) => {
        const subtaskAssignees = Array.isArray(subtask.assignees)
          ? subtask.assignees
          : subtask.assigneeName
            ? [{ name: subtask.assigneeName, login: subtask.assigneeLogin }]
            : [];
        subTaskRows.push([
          task.id,
          task.title,
          subtask.id,
          subtask.title,
          subtask.isCompleted ? "Tamamlanıb" : "Tamamlanmayıb",
          approvalLabel(subtask.approvalStatus),
          subtaskAssignees
            .map((person) => person.login
              ? `${person.name} (${person.login})`
              : person.name)
            .join(", "),
          subtask.completedByLogin
            ? `${subtask.completedByName || ""} (${subtask.completedByLogin})`
            : subtask.completedByName,
          subtask.submittedById,
          dateValue(subtask.submittedAt),
          subtask.reviewerId || subtask.reviewedById,
          dateValue(subtask.reviewedAt),
        ]);
      });
    });

    const xmlEscape = (value: unknown) =>
      String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&apos;");
    const worksheet = (name: string, rows: unknown[][]) =>
      `<Worksheet ss:Name="${xmlEscape(name)}"><Table>${rows.map((row, index) =>
        `<Row>${row.map((cell) => {
          const isDate = cell instanceof Date;
          const value = isDate ? cell.toISOString() : cell;
          const style = index === 0
            ? ' ss:StyleID="Header"'
            : isDate
              ? ' ss:StyleID="DateTime"'
              : "";
          return `<Cell${style}><Data ss:Type="${isDate ? "DateTime" : "String"}">${xmlEscape(value)}</Data></Cell>`;
        }).join("")}</Row>`,
      ).join("")}</Table></Worksheet>`;
    const workbook = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="Header"><Font ss:Bold="1"/></Style><Style ss:ID="DateTime"><NumberFormat ss:Format="dd.mm.yyyy hh:mm"/></Style></Styles>${worksheet("Tapşırıqlar", taskRows)}${worksheet("Alt tapşırıqlar", subTaskRows)}</Workbook>`;
    const blob = new Blob(["\uFEFF", workbook], { type: "application/vnd.ms-excel;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tasklar-${new Date().toISOString().slice(0, 10)}.xls`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const activeNotes =
    notes.filter(
      (n) =>
        !n.isCompleted,
    );

  const completedNotes =
    notes.filter(
      (n) =>
        n.isCompleted,
    );

  const renderTaskMeta = (
    task: NewTask,
    part:
      | "right"
      | "sub",
  ) => {
    const assignedPeople: any[] =
      task.currentAssignees?.length
        ? task.currentAssignees
        : task.assignees ?? [];
    const lastRouteRecipients = task.routingHistory?.length
      ? task.routingHistory[task.routingHistory.length - 1].recipients
          .filter((recipient) => !recipient.isInformationOnly)
      : [];
    const lastRouteRecipient = lastRouteRecipients[lastRouteRecipients.length - 1];

    // Yönləndirmə zənciri hər kəsə görünür. Müəssisə rəhbəri (Admin) üçün
    // ilk icraçı (bölmə rəhbəri) tam status rəngində, sonrakılar informativ
    // (boz); digər rollarda hər kəsin statusu tam rəngdə göstərilir.
    const chainPeople: {
      login: string;
      fullName: string;
      status?: string;
      id?: string;
      isObserver?: boolean;
      _informational?: boolean;
      _gapBefore?: boolean;
      _isOriginator?: boolean;
    }[] = [];
    if (task.routingHistory) {
      // Zəncir göndərəndən başlayır — yaradıcı birbaşa təyin edibsə də
      // (məs. Karimov → İsmayılov) dashboard-da mənbə görünsün.
      const firstStep = task.routingHistory[0];
      if (firstStep?.fromLogin) {
        const originator = assignedPeople.find(
          (p) => p.login === firstStep.fromLogin || p.id === firstStep.fromUserId,
        );
        chainPeople.push({
          ...(originator ?? {
            login: firstStep.fromLogin,
            fullName: firstStep.fromName || firstStep.fromLogin,
            id: firstStep.fromUserId,
          }),
          // Tapşırığı ilk verən (originator) həmişə sadəcə boz rəngdə görünür.
          status:
            task.isCompleted &&
            task.completionApprovalStatus === "Approved"
              ? "tamamlandi"
              : (originator?.status || "gozlenir"),
          _informational: false,
          _isOriginator: true,
        });
      }
      let recipientCount = 0;
      for (const step of task.routingHistory) {
        for (const recipient of step.recipients) {
          if (recipient.isInformationOnly) continue;
          if (chainPeople.some((p) => p.login === recipient.login)) continue;
          const person =
            assignedPeople.find(
              (p) => p.login === recipient.login || p.id === recipient.userId,
            ) || {
              login: recipient.login,
              fullName: recipient.fullName,
              status: "gozlenir",
            };
          chainPeople.push({
            ...person,
            _informational:
              currentUser.role === "Admin" && recipientCount > 0,
          });
          recipientCount++;
        }
      }
    }
    const showChain = chainPeople.length > 1;

    // İstifadəçi özünü zəncirdə görmür (birbaşa verilən taskda da).
    // Özündən sonrakı adama ötürən varsa, boşluq uzun SVG oxla göstərilir.
    {
      const filtered: typeof chainPeople = [];
      let prevHiddenSelf = false;
      for (let i = 0; i < chainPeople.length; i++) {
        const person = chainPeople[i];
        const hideSelf = person.login === currentUser.login;
        if (!hideSelf) {
          if (prevHiddenSelf) person._gapBefore = true;
          filtered.push(person);
        }
        prevHiddenSelf = hideSelf;
      }
      chainPeople.splice(0, chainPeople.length, ...filtered);
    }

    // Tapşırığı ilk verən öz verdiyi tasklarda zəncirin əvvəlində özünü görmür.
    if (chainPeople[0]?.login === currentUser.login) {
      chainPeople.shift();
    }


    let people: any[] = showChain
      ? chainPeople
      : lastRouteRecipient
        ? [
            assignedPeople.find((person) =>
              person.login === lastRouteRecipient.login ||
              person.id === lastRouteRecipient.userId,
            ) || {
              login: lastRouteRecipient.login,
              fullName: lastRouteRecipient.fullName,
              status: "gozlenir",
            },
          ]
        : assignedPeople.slice(-1);

    const subs: any[] =
      task.subTasks ||
      [];

    // Kartdakı alt tapşırıq siyahısı əsas tapşırıqdakı kimi bölünür:
    // aktiv tapşırıqda yalnız aktiv, tamamlanmış tapşırıqda yalnız
    // icra olunmuş alt tapşırıqlar görünür (sayğac ümumi qalır).
    const visibleSubs: any[] = task.isCompleted
      ? subs.filter((x: any) => x.isCompleted)
      : subs.filter((x: any) => !x.isCompleted);

    // Qırmızı ikon yalnız oxunmamış mesaj olduqda görünür. Yeni yaradılmış
    // taskda icraçı hələ taskı görmədiyi üçün unreadByLogins-ə düşür, amma
    // mesaj olmadığı üçün qırmızı olmamalıdır.
    const hasUnreadMessages =
      Array.isArray(task.unreadByLogins) &&
      task.unreadByLogins.includes(currentUser.login) &&
      (task.comments ?? []).some((c) => !c.isDeleted);

    if (
      part ===
      "sub"
    ) {
      if (
        subs.length ===
        0
      ) {
        return null;
      }

      return (
        <>
          <div className="task-meta">
            <span className="task-alttapsirig-info">
              {
                subs.filter(
                  (x: any) =>
                    x.isCompleted,
                ).length
              }{" "}
              of{" "}
              {
                subs.length
              }
            </span>
          </div>

          <div className="task-subs">
            {visibleSubs.map(
              (
                x: any,
                i: number,
              ) => {
                const done =
                  !!x.isCompleted;

                const unseen =
                  done &&
                  Array.isArray(
                    x.unreadByLogins,
                  ) &&
                  x.unreadByLogins.includes(
                    currentUser.login,
                  );

                return (
                  <div
                    key={
                      x.id ??
                      i
                    }
                    className={`task-sub${
                      done
                        ? " done"
                        : ""
                    }${
                      unseen
                        ? " unseen"
                        : ""
                    }`}
                    title={
                      unseen
                        ? "Alt tapşırıq icra olundu (yeni)"
                        : done
                          ? "Alt tapşırıq icra olundu"
                          : "Alt tapşırıq"
                    }
                  >
                    {unseen ? (
                      <span className="alt-dot" />
                    ) : (
                      <span
                        className={`alt-bullet${
                          done
                            ? " done"
                            : ""
                        }`}
                      />
                    )}

                    <span className="task-sub-label-group">
                      <span className="task-sub-name">
                        {getSubTaskTitle(x)}
                      </span>
                      {getSubTaskAssigneeInitials(x) && (
                        <span className="task-sub-assignees">
                          {getSubTaskAssigneeInitials(x)}
                        </span>
                      )}
                    </span>
                  </div>
                );
              },
            )}
          </div>
        </>
      );
    }

    let deadlineLabel =
      "";

    let deadlineClass =
      "";

    if (
      task.deadline
    ) {
      const d =
        new Date(
          task.deadline as string,
        );

      if (
        isNaN(
          d.getTime(),
        )
      ) {
        deadlineLabel =
          String(
            task.deadline,
          );

        deadlineClass =
          " normal";
      } else {
        d.setHours(
          0,
          0,
          0,
          0,
        );

        deadlineLabel =
          formatDate(
            d,
          );

        if (
          !task.isCompleted
        ) {
          const diff =
            Math.round(
              (d.getTime() -
                today.getTime()) /
                86400000,
            );

          if (
            diff <
            0
          ) {
            deadlineClass =
              " overdue";
          } else if (
            diff <=
            1
          ) {
            deadlineClass =
              " soon";
          } else {
            deadlineClass =
              " normal";
          }
        } else {
          deadlineClass =
            " normal";
        }
      }
    }

    return (
      <div className="task-meta">
        <TaskPeopleChain people={people} showChain={showChain} />

        <span
          className={`task-chat-icon${hasUnreadMessages ? " unread" : ""}`}
          title={hasUnreadMessages ? "Yeni mesaj" : "Mesajlar"}
          aria-label={hasUnreadMessages ? "Yeni mesaj" : "Mesajlar"}
          onClick={(e) => {
            e.stopPropagation();
            openTask(task);
          }}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          {hasUnreadMessages ? <FaComment /> : <FaRegComment />}
        </span>

        <span className="task-meta-divider" aria-hidden="true" />

        <span className="task-deadline-slot">
          {task.deadline && (
            <span
              className={`task-deadline-chip${deadlineClass}`}
              title={`Son tarix: ${deadlineLabel}`}
            >
              <FaRegCalendarAlt />
              {
                deadlineLabel
              }
            </span>
          )}
        </span>
      </div>
    );
  };

  const currentTheme =
    THEMES.find(
      (t) =>
        t.id ===
        background,
    ) ||
    THEMES.find(
      (t) =>
        t.id ===
        "blue",
    )!;

  return (
    <div
      className={`dashboard ${
        darkMode
          ? "dark-mode"
          : ""
      } ${
        isSidebarCollapsed
          ? "sidebar-collapsed"
          : ""
      }`}
      data-bg={
        background
      }
      style={
        {
          "--todo-main-gradient":
            currentTheme.css,
          "--todo-background-image":
            background === "custom" && customBackground
              ? `linear-gradient(rgba(20, 30, 55, 0.34), rgba(20, 30, 55, 0.34)), url("${customBackground}")`
              : "none",
        } as React.CSSProperties
      }
    >
      <Sidebar
        currentUser={
          currentUser
        }
        onLogout={() =>
          setIsLogoutModalOpen(
            true,
          )
        }
        activePage={
          activePage
        }
        onPageChange={(
          page,
        ) =>
          setActivePage(
            page as
              | "tasks"
              | "notes"
              | "ayarlar"
              | "bolmeler"
              | "users"
              | "performans"
              | "elanlar"
              | "companies"
              | "aktivlik",
          )
        }
        isCollapsed={
          isSidebarCollapsed
        }
        onToggleCollapse={() =>
          setIsSidebarCollapsed(
            (prev) =>
              !prev,
          )
        }
      />

      <main className="main-content">
        {currentUser.role === "Admin" &&
          ["bolmeler", "users", "performans", "elanlar"].includes(activePage) && (
            <div className="dashboard-admin-content">
              <InstitutionAdminPanel
                embedded
                currentUser={currentUser as unknown as PanelUser}
                onLogout={onLogout}
                onGoToDashboard={() => setActivePage("tasks")}
                activePage={
                  activePage as
                    | "bolmeler"
                    | "users"
                    | "performans"
                    | "elanlar"
                }
                onActivePageChange={(page) => setActivePage(page)}
              />
            </div>
          )}

        {currentUser.role === "DepartmentAdmin" &&
          ["users", "performans", "elanlar"].includes(activePage) && (
            <div className="dashboard-admin-content">
              <DepartmentAdminPanel
                embedded
                currentUser={currentUser as unknown as PanelUser}
                onLogout={onLogout}
                onGoToDashboard={() => setActivePage("tasks")}
                activePage={
                  activePage as "users" | "performans" | "elanlar"
                }
                onActivePageChange={(page) => setActivePage(page)}
              />
            </div>
          )}

        {currentUser.role === "SuperAdmin" &&
          [
            "companies",
            "bolmeler",
            "users",
            "performans",
            "elanlar",
            "aktivlik",
          ].includes(activePage) && (
            <div className="dashboard-admin-content">
              <SuperAdminPanel
                embedded
                currentUser={currentUser as unknown as PanelUser}
                onLogout={onLogout}
                activePage={
                  activePage as
                    | "companies"
                    | "bolmeler"
                    | "users"
                    | "performans"
                    | "elanlar"
                    | "aktivlik"
                }
                onActivePageChange={(page) => setActivePage(page)}
              />
            </div>
          )}

        {activePage ===
          "tasks" && (
          <section className="bolme">
            <div className="baslig-sira">
              <div className="page-title-area">
                <h2 className="page-title-with-icon">
                  <FaTasks className="page-title-icon" />
                  <span>
                    Tapşırıqlar
                  </span>
                </h2>
              </div>

              <div className="baslig-search-wrapper">
                <FaSearch className="baslig-search-icon" />

                <input
                  className="baslig-search"
                  type="text"
                  placeholder="Tapşırıq və alt tapşırıq axtar..."
                  value={
                    activeSearch
                  }
                  onChange={(
                    e,
                  ) =>
                    setActiveSearch(
                      e.target
                        .value,
                    )
                  }
                />
              </div>

              <div
                className="theme-menu-wrapper"
                ref={
                  themeMenuRef
                }
              >
                <button
                  className="theme-menu-btn"
                  title="Menyu"
                  onClick={() =>
                    setIsThemeMenuOpen(
                      (prev) =>
                        !prev,
                    )
                  }
                >
                  <FaEllipsisV />
                </button>

                {isThemeMenuOpen && (
                  <div className="theme-menu">
                    <button
                      className="theme-menu-item"
                      onClick={() => {
                        setIsThemeMenuOpen(false);
                        exportTasksToExcel();
                      }}
                    >
                      <FaFileExcel />
                      <span>Excel-ə ixrac et</span>
                    </button>

                    <button
                      className="theme-menu-item"
                      onClick={() => {
                        setIsThemeMenuOpen(
                          false,
                        );
                        window.print();
                      }}
                    >
                      <FaPrint />
                      <span>
                        Print list
                      </span>
                    </button>

                    <button
                      className="theme-menu-item"
                      onClick={() => {
                        setIsThemeMenuOpen(
                          false,
                        );
                        setIsEmailModalOpen(
                          true,
                        );
                      }}
                    >
                      <FaEnvelope />
                      <span>
                        Email list
                      </span>
                    </button>

                    <button
                      className={`theme-menu-item ${
                        isSortSubmenuOpen
                          ? "open"
                          : ""
                      }`}
                      onClick={() =>
                        setIsSortSubmenuOpen(
                          (prev) =>
                            !prev,
                        )
                      }
                    >
                      <FaSortAmountDown />
                      <span>
                        Sort by
                      </span>
                      <FaChevronRight className="submenu-arrow" />
                    </button>

                    {isSortSubmenuOpen && (
                      <div className="theme-submenu">
                        {SORT_OPTIONS.map(
                          (
                            opt,
                          ) => (
                            <button
                              key={
                                opt.id
                              }
                              className={`theme-menu-item ${
                                sortBy ===
                                opt.id
                                  ? "active"
                                  : ""
                              }`}
                              onClick={() =>
                                selectSort(
                                  opt.id,
                                )
                              }
                            >
                              <span>
                                {
                                  opt.label
                                }
                              </span>
                            </button>
                          ),
                        )}
                      </div>
                    )}

                    <div className="theme-menu-divider" />

                    <button
                      className="theme-menu-item"
                      onClick={() =>
                        setDarkMode(
                          (p) =>
                            !p,
                        )
                      }
                    >
                      {darkMode ? (
                        <FaSun />
                      ) : (
                        <FaMoon />
                      )}

                      <span>
                        {darkMode
                          ? "İşıq rejimi"
                          : "Gecə rejimi"}
                      </span>
                    </button>

                    <div className="theme-menu-divider" />

                    <button
                      className={`theme-menu-item${background === "custom" ? " active" : ""}`}
                      onClick={() => backgroundImageInputRef.current?.click()}
                    >
                      <FaImage />
                      <span>{background === "custom" ? "Şəkli dəyiş" : "Öz şəklini seç"}</span>
                    </button>
                    <input
                      ref={backgroundImageInputRef}
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(event) => {
                        void handleBackgroundImageSelected(event.target.files?.[0]);
                        event.target.value = "";
                      }}
                    />
                    {backgroundImageError && (
                      <p className="background-image-error" role="alert">
                        {backgroundImageError}
                      </p>
                    )}
                    {customBackground && (
                      <button className="theme-menu-item" onClick={removeCustomBackground}>
                        <FaTimes />
                        <span>Öz şəklini sil</span>
                      </button>
                    )}

                    {(
                      [
                        "gradient",
                        "photo",
                      ] as const
                    ).map(
                      (
                        group,
                      ) => (
                        <div
                          key={
                            group
                          }
                          className="theme-group"
                        >
                          <div className="theme-menu-title">
                            {group ===
                            "gradient"
                              ? "Gradientlər"
                              : "Fotolar"}
                          </div>

                          <div className="theme-swatch-grid">
                            {THEMES.filter(
                              (
                                t,
                              ) =>
                                t.group ===
                                group,
                            ).map(
                              (
                                theme,
                              ) => (
                                <button
                                  key={
                                    theme.id
                                  }
                                  type="button"
                                  title={
                                    theme.label
                                  }
                                  aria-label={
                                    theme.label
                                  }
                                  className={`theme-swatch ${
                                    background ===
                                    theme.id
                                      ? "active"
                                      : ""
                                  }`}
                                  style={{
                                    background:
                                      theme.css,
                                  }}
                                  onClick={() =>
                                    selectBackground(
                                      theme.id,
                                    )
                                  }
                                >
                                  {background ===
                                    theme.id && (
                                    <FaCheck className="theme-swatch-check" />
                                  )}
                                </button>
                              ),
                            )}
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
              <NotificationCenter className="dashboard-notification-center" />
            </div>

            <div className="content">
              <div className="tasks-scroll">
                {myActiveTasks.length ===
                0 ? (
                  <p className="empty-message">
                    Hələ tapşırıq yoxdur
                  </p>
                ) : (
                  myActiveTasks.map(
                    (
                      task,
                    ) => (
                      <div
                        key={
                          task.id
                        }
                        className={`task-item${
                          checkingTaskId ===
                          task.id
                            ? " checking"
                            : ""
                        }${
                          task.creatorLogin !==
                            currentUser.login &&
                          flashTaskIds.has(
                            task.id,
                          )
                            ? " task-flash"
                            : ""
                        }`}
                        onClick={() =>
                          openTask(
                            task,
                          )
                        }
                        onContextMenu={(
                          e,
                        ) => {
                          if (
                            task.creatorLogin !==
                            currentUser.login
                          ) {
                            return;
                          }

                          e.preventDefault();

                          setContextMenu(
                            {
                              x:
                                e.clientX,
                              y:
                                e.clientY,
                              task,
                            },
                          );
                        }}
                      >
                        <div className="task-header">
                          <div
                            className={`checkbox-wrapper${
                              canReviewTaskCompletion(task)
                                ? " approval-hover"
                                : ""
                            }`}
                            onClick={(e) => {
                              if (canReviewTaskCompletion(task)) {
                                e.stopPropagation();
                                return;
                              }
                              handleCheckboxClick(e, task);
                            }}
                            onDoubleClick={(
                              e,
                            ) =>
                              e.stopPropagation()
                            }
                          >
                            {checkingTaskId ===
                            task.id ? (
                              <FaCheckCircle className="checkbox-icon checking-anim" />
                            ) : canReviewTaskCompletion(task) ? (
                              <>
                                <FaRegCircle className="checkbox-icon clickable-check" />
                                <div className="task-approval-hover-actions">
                                  <button
                                    type="button"
                                    className="task-approval-action approve"
                                    title="Təsdiqlə"
                                    aria-label="Təsdiqlə"
                                    onClick={(e) => handleTaskCompletionReview(e, task, true)}
                                  >
                                    <FaCheck />
                                  </button>
                                  <button
                                    type="button"
                                    className="task-approval-action reject"
                                    title="Düzəlişə qaytar"
                                    aria-label="Düzəlişə qaytar"
                                    onClick={(e) => handleTaskCompletionReview(e, task, false)}
                                  >
                                    <FaTimes />
                                  </button>
                                </div>
                              </>
                            ) : (
                              <FaRegCircle
                                className={`checkbox-icon${
                                  isDirectCompleter ||
                                  task.creatorLogin === currentUser.login
                                    ? " clickable-check"
                                    : ""
                                }`}
                              />
                            )}
                          </div>

                          <div className="task-main">
                            <span className="task-title">
                              {
                                task.title
                              }
                            </span>

                          </div>

                          <div className="task-header-right">
                            {renderTaskMeta(
                              task,
                              "right",
                            )}

                            <span
                              className={`task-star${
                                task.id && favoriteTaskIds.includes(task.id)
                                  ? " aktiv"
                                  : ""
                              }`}
                              title={
                                task.id && favoriteTaskIds.includes(task.id)
                                  ? "Favoritlərdən çıxar"
                                  : "Favoritlərə əlavə et"
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                void toggleTaskFavorite(task);
                              }}
                              onDoubleClick={(e) => e.stopPropagation()}
                            >
                              {task.id && favoriteTaskIds.includes(task.id)
                                ? "★"
                                : "☆"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ),
                  )
                )}

                {myCompletedTasks.length >
                  0 && (
                  <div className="completed-section">
                    <div
                      className="completed-toggle"
                      onClick={() =>
                        setCompletedOpen(
                          (prev) =>
                            !prev,
                        )
                      }
                    >
                      <span className="completed-arrow">
                        {completedOpen
                          ? "▼"
                          : "▶"}
                      </span>

                      <span>
                        Tamamlanmış
                      </span>

                      <span className="completed-badge">
                        {
                          myCompletedTasks.length
                        }
                      </span>

                      <div
                        className="baslig-search-wrapper"
                        onClick={(
                          e,
                        ) =>
                          e.stopPropagation()
                        }
                      >
                        <FaSearch className="baslig-search-icon" />

                        <input
                          className="baslig-search"
                          type="text"
                          placeholder="Tapşırıq və alt tapşırıq axtar..."
                          value={
                            completedSearch
                          }
                          onChange={(
                            e,
                          ) => {
                            setCompletedSearch(
                              e.target
                                .value,
                            );

                            if (
                              !completedOpen
                            ) {
                              setCompletedOpen(
                                true,
                              );
                            }
                          }}
                        />
                      </div>
                    </div>

                    {completedOpen && (
                      <div className="completed-list">
                        {filteredCompletedTasks.map(
                          (
                            task,
                          ) => (
                            <div
                              key={
                                task.id
                              }
                              className="task-item completed"
                              onClick={() =>
                                openTask(
                                  task,
                                )
                              }
                              onContextMenu={(
                                e,
                              ) => {
                                if (
                                  task.creatorLogin !==
                                  currentUser.login
                                ) {
                                  return;
                                }

                                e.preventDefault();

                                setContextMenu(
                                  {
                                    x:
                                      e.clientX,
                                    y:
                                      e.clientY,
                                    task,
                                  },
                                );
                              }}
                            >
                              <div className="task-header">
                                <div
                                  className="checkbox-wrapper"
                                  onClick={(
                                    e,
                                  ) => {
                                    e.stopPropagation();

                                    if (
                                      task.creatorLogin !==
                                      currentUser.login
                                    ) {
                                      return;
                                    }

                                    const restored =
                                      {
                                        ...task,
                                        isCompleted:
                                          false,
                                        completedAt:
                                          undefined,
                                      };

                                    handleUpdateTask(
                                      restored,
                                    );

                                    tasksAPI
                                      .complete(
                                        task.id,
                                        false,
                                      )
                                      .catch(
                                        () => {},
                                      );
                                  }}
                                  onDoubleClick={(
                                    e,
                                  ) =>
                                    e.stopPropagation()
                                  }
                                >
                                  <FaCheckCircle className="checkbox-icon done" />
                                </div>

                                <div className="task-main">
                                  <span className="task-title completed-title">
                                    {
                                      task.title
                                    }
                                  </span>
                                </div>

                                <div className="task-header-right">
                                  {renderTaskMeta(
                                    task,
                                    "right",
                                  )}

                                  <span
                                    className={`task-star${task.id && favoriteTaskIds.includes(task.id) ? " aktiv" : ""}`}
                                    title={
                                      task.id && favoriteTaskIds.includes(task.id)
                                        ? "Favoritlərdən çıxar"
                                        : "Favoritlərə əlavə et"
                                    }
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void toggleTaskFavorite(task);
                                    }}
                                    onDoubleClick={(e) => e.stopPropagation()}
                                  >
                                    {task.id && favoriteTaskIds.includes(task.id) ? "★" : "☆"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="footer">
              {isInlineAdd ? (
                <div className="quick-add-row quick-add-row-inline">
                  <div className="quick-add-box">
                    <FaRegCircle className="quick-add-icon" />

                    <input
                      type="text"
                      className="quick-add-input"
                      autoFocus
                      placeholder="Tapşırığın adını yazın..."
                      value={
                        newTaskTitle
                      }
                      onChange={(
                        e,
                      ) =>
                        setNewTaskTitle(
                          e.target
                            .value,
                        )
                      }
                      onKeyDown={(
                        e,
                      ) => {
                        handleQuickAddTask(
                          e,
                        );

                        if (
                          e.key ===
                          "Enter"
                        ) {
                          setIsInlineAdd(
                            false,
                          );
                        }

                        if (
                          e.key ===
                          "Escape"
                        ) {
                          setNewTaskTitle(
                            "",
                          );

                          setIsInlineAdd(
                            false,
                          );
                        }
                      }}
                      onBlur={() => {
                        if (
                          !newTaskTitle.trim()
                        ) {
                          setIsInlineAdd(
                            false,
                          );
                        }
                      }}
                    />
                  </div>
                </div>
              ) : (
                <button
                  className="quick-add-row quick-add-btn"
                  onClick={() =>
                    setIsInlineAdd(
                      true,
                    )
                  }
                >
                  <FaPlus className="quick-add-icon" />

                  <span className="quick-add-label">
                    Tapşırıq əlavə et
                  </span>
                </button>
              )}
            </div>
          </section>
        )}

        {activePage ===
          "notes" && (
          <section className="bolme">
            <div className="baslig-sira notes-header">
              <div className="page-title-area">
                <h2 className="page-title-with-icon">
                  <span>
                    Şəxsi qeydlərim
                  </span>
                </h2>
              </div>
              <NotificationCenter className="dashboard-notification-center" />
            </div>

            <div className="content notes-content">
              <div className="note-input-row">
                <FaCircle className="note-input-icon" />

                <input
                  type="text"
                  className="note-input"
                  placeholder="Yeni qeyd əlavə et..."
                  value={
                    newNoteText
                  }
                  onChange={(
                    e,
                  ) =>
                    setNewNoteText(
                      e.target
                        .value,
                    )
                  }
                  onKeyDown={
                    handleAddNote
                  }
                />
              </div>

              {activeNotes.map(
                (
                  note,
                ) => (
                  <div
                    key={
                      note.id
                    }
                    className={`note-item${
                      fadingNoteId ===
                      note.id
                        ? " fading"
                        : ""
                    }`}
                    onClick={() =>
                      handleNoteClick(
                        note,
                      )
                    }
                  >
                    <div
                      className="note-check"
                      onClick={(
                        e,
                      ) =>
                        handleToggleNote(
                          e,
                          note.id,
                        )
                      }
                    >
                      <FaRegCircle className="note-circle" />
                    </div>

                    <span className="note-metn">
                      {
                        note.text
                      }
                    </span>

                    <div className="note-item-actions">
                      <FaTrash
                        className="note-delete-icon"
                        onClick={(
                          e,
                        ) =>
                          handleNoteDelete(
                            e,
                            note.id,
                          )
                        }
                      />
                    </div>
                  </div>
                ),
              )}

              {completedNotes.length >
                0 && (
                <div className="completed-section">
                  <div
                    className="completed-toggle"
                    onClick={() =>
                      setIsCompletedNotesOpen(
                        !isCompletedNotesOpen,
                      )
                    }
                  >
                    <span className="completed-arrow">
                      {isCompletedNotesOpen
                        ? "▼"
                        : "▶"}
                    </span>

                    <span>
                      Tamamlanmış
                    </span>

                    <span className="completed-badge">
                      {
                        completedNotes.length
                      }
                    </span>
                  </div>

                  {isCompletedNotesOpen && (
                    <div className="completed-list">
                      {completedNotes.map(
                        (
                          note,
                        ) => (
                          <div
                            key={
                              note.id
                            }
                            className="note-item completed"
                            onClick={() =>
                              handleNoteClick(
                                note,
                              )
                            }
                          >
                            <div className="note-check">
                              <FaCheckCircle className="note-circle done" />
                            </div>

                            <span className="note-metn completed-title">
                              {
                                note.text
                              }
                            </span>

                            <div className="note-item-actions">
                              <FaTrash
                                className="note-delete-icon"
                                onClick={(
                                  e,
                                ) => {
                                  e.stopPropagation();

                                  handleNoteDelete(
                                    e,
                                    note.id,
                                  );
                                }}
                              />
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="footer" />
          </section>
        )}

        {activePage ===
          "ayarlar" && (
          <section className="bolme">
            <div className="baslig-sira settings-header">
              <div className="page-title-area">
                <h2 className="page-title-with-icon">
                  <span>
                    Parametrlər
                  </span>
                </h2>
              </div>
              <NotificationCenter className="dashboard-notification-center" />
            </div>

            <div className="content settings-content">
              <div className="settings-cards">
                <div className="ayar-card settings-profile-card">
                  <div className="ayar-card-header">
                    <div className="ayar-card-icon profile-icon">
                      <FaUser />
                    </div>

                    <div>
                      <h3>
                        Profil
                      </h3>

                      <p>
                        Hesab məlumatlarınız
                      </p>
                    </div>
                  </div>

                  <div className="ayar-profile-body">
                    <div className="ayar-profil-avatar">
                      {currentUser.fullName
                        .charAt(
                          0,
                        )
                        .toUpperCase()}
                    </div>

                    <div className="ayar-profil-info">
                      <span className="ayar-profil-ad">
                        {
                          currentUser.fullName
                        }
                      </span>

                      <span className="ayar-profil-rol">
                        {
                          getRoleDisplayName(currentUser.role)
                        }
                      </span>
                    </div>
                  </div>

                  <div className="ayar-info-row">
                    <span>
                      Login
                    </span>

                    <strong>
                      {
                        currentUser.login
                      }
                    </strong>
                  </div>
                </div>

                <div className="ayar-card settings-form-card">
                  <div className="ayar-card-header">
                    <div className="ayar-card-icon login-icon">
                      <FaUser />
                    </div>

                    <div>
                      <h3>
                        Login
                      </h3>

                      <p>
                        Giriş məlumatını dəyiş
                      </p>
                    </div>
                  </div>

                  <div className="ayar-form">
                    <div className="ayar-form-group">
                      <label>
                        Cari parol
                      </label>

                      <input
                        type="password"
                        placeholder="Cari parol"
                        value={
                          currentPasswordForLogin
                        }
                        onChange={(
                          e,
                        ) =>
                          setCurrentPasswordForLogin(
                            e.target
                              .value,
                          )
                        }
                      />
                    </div>

                    <div className="ayar-form-group">
                      <label>
                        Yeni login
                      </label>

                      <input
                        type="text"
                        placeholder="Yeni login"
                        value={
                          newLogin
                        }
                        onChange={(
                          e,
                        ) =>
                          setNewLogin(
                            e.target
                              .value,
                          )
                        }
                      />
                    </div>

                    {settingsError &&
                      settingsError.includes(
                        "login",
                      ) && (
                        <p className="ayar-error">
                          {
                            settingsError
                          }
                        </p>
                      )}

                    <button
                      className="ayar-btn"
                      onClick={async () => {
                        if (
                          !currentPasswordForLogin.trim()
                        ) {
                          setSettingsError(
                            "login: Cari parolu daxil edin",
                          );

                          return;
                        }

                        if (
                          !newLogin.trim()
                        ) {
                          setSettingsError(
                            "login: Yeni login daxil edin",
                          );

                          return;
                        }

                        setSettingsError(
                          "",
                        );

                        try {
                          const {
                            authAPI,
                            setToken,
                          } =
                            await import(
                              "../../services/api"
                            );

                          const res =
                            await authAPI.changeCredentials(
                              currentPasswordForLogin.trim(),
                              newLogin.trim(),
                              undefined,
                            );

                          if (
                            res?.token
                          ) {
                            setToken(
                              res.token,
                            );
                          }

                          setSettingsSuccess(
                            "login",
                          );

                          setNewLogin(
                            "",
                          );

                          setCurrentPasswordForLogin(
                            "",
                          );

                          setTimeout(
                            () =>
                              setSettingsSuccess(
                                "",
                              ),
                            3000,
                          );
                        } catch (
                          err: any
                        ) {
                          setSettingsError(
                            "login: " +
                              (err.message ||
                                "Xəta"),
                          );
                        }
                      }}
                    >
                      {settingsSuccess ===
                      "login"
                        ? "✓ Yeniləndi"
                        : "Logini dəyiş"}
                    </button>
                  </div>
                </div>

                <div className="ayar-card settings-form-card">
                  <div className="ayar-card-header">
                    <div className="ayar-card-icon password-icon">
                      <FaLock />
                    </div>

                    <div>
                      <h3>
                        Parol
                      </h3>

                      <p>
                        Hesab parolunu dəyiş
                      </p>
                    </div>
                  </div>

                  <div className="ayar-form">
                    <div className="ayar-form-group">
                      <label>
                        Cari parol
                      </label>

                      <input
                        type="password"
                        placeholder="Cari parol"
                        value={
                          currentPassword
                        }
                        onChange={(
                          e,
                        ) =>
                          setCurrentPassword(
                            e.target
                              .value,
                          )
                        }
                      />
                    </div>

                    <div className="ayar-form-group">
                      <label>
                        Yeni parol
                      </label>

                      <input
                        type="password"
                        placeholder="Yeni parol"
                        value={
                          newPassword
                        }
                        onChange={(
                          e,
                        ) =>
                          setNewPassword(
                            e.target
                              .value,
                          )
                        }
                      />
                    </div>

                    <div className="ayar-form-group">
                      <label>
                        Parolu təkrarla
                      </label>

                      <input
                        type="password"
                        placeholder="Parolu təkrarla"
                        value={
                          confirmNewPassword
                        }
                        onChange={(
                          e,
                        ) =>
                          setConfirmNewPassword(
                            e.target
                              .value,
                          )
                        }
                      />
                    </div>

                    {settingsError &&
                      settingsError.includes(
                        "parol",
                      ) && (
                        <p className="ayar-error">
                          {
                            settingsError
                          }
                        </p>
                      )}

                    <button
                      className="ayar-btn"
                      onClick={async () => {
                        if (
                          !currentPassword.trim()
                        ) {
                          setSettingsError(
                            "parol: Cari parolu daxil edin",
                          );

                          return;
                        }

                        if (
                          !newPassword.trim()
                        ) {
                          setSettingsError(
                            "parol: Yeni parolu daxil edin",
                          );

                          return;
                        }

                        if (
                          newPassword !==
                          confirmNewPassword
                        ) {
                          setSettingsError(
                            "parol: Parollar uyğun gəlmir",
                          );

                          return;
                        }

                        setSettingsError(
                          "",
                        );

                        try {
                          const {
                            authAPI,
                            setToken,
                          } =
                            await import(
                              "../../services/api"
                            );

                          const res =
                            await authAPI.changeCredentials(
                              currentPassword.trim(),
                              undefined,
                              newPassword.trim(),
                            );

                          if (
                            res?.token
                          ) {
                            setToken(
                              res.token,
                            );
                          }

                          setSettingsSuccess(
                            "parol",
                          );

                          setCurrentPassword(
                            "",
                          );

                          setNewPassword(
                            "",
                          );

                          setConfirmNewPassword(
                            "",
                          );

                          setTimeout(
                            () =>
                              setSettingsSuccess(
                                "",
                              ),
                            3000,
                          );
                        } catch (
                          err: any
                        ) {
                          setSettingsError(
                            "parol: " +
                              (err.message ||
                                "Xəta"),
                          );
                        }
                      }}
                    >
                      {settingsSuccess ===
                      "parol"
                        ? "✓ Yeniləndi"
                        : "Parolu dəyiş"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="footer" />
          </section>
        )}
      </main>

      <AnnouncementNotice
        currentUser={
          currentUser
        }
      />

      <TaskModal
        isOpen={
          isTaskModalOpen
        }
        onClose={() =>
          setIsTaskModalOpen(
            false,
          )
        }
        currentUser={
          currentUser
        }
        onSave={
          handleSaveTask
        }
      />

      {sidePanelTask && (
        <TaskSidePanel
          task={
            sidePanelTask
          }
          currentUser={
            currentUser as any
          }
          onClose={() =>
            setSidePanelTask(
              null,
            )
          }
          onUpdateTask={
            handleUpdateTask
          }
          onDeleteTask={
            handleDeleteTask
          }
          onTaskFavoriteChange={(
            taskId,
            isFavorite,
          ) =>
            setFavoriteTaskIds(
              (
                prev,
              ) =>
                isFavorite
                  ? prev.includes(
                      taskId,
                    )
                    ? prev
                    : [
                        ...prev,
                        taskId,
                      ]
                  : prev.filter(
                      (
                        id,
                      ) =>
                        id !==
                        taskId,
                    ),
            )
          }
          sidebarCollapsed={isSidebarCollapsed}
        />
      )}

      <NoteDetailModal
        isOpen={
          isNoteDetailOpen
        }
        onClose={() => {
          setIsNoteDetailOpen(
            false,
          );

          setSelectedNote(
            null,
          );
        }}
        note={
          selectedNote
        }
        onSave={
          handleNoteSave
        }
      />

      {isLogoutModalOpen && createPortal(
        <div
          className="logout-modal-overlay"
          onClick={() =>
            setIsLogoutModalOpen(
              false,
            )
          }
        >
          <div
            className="logout-modal"
            role="dialog"
            aria-modal="true"
            onClick={(
              e,
            ) =>
              e.stopPropagation()
            }
          >
            <div className="logout-modal-icon">
              <FaSignOutAlt />
            </div>

            <h3 className="logout-modal-title">
              Çıxış etmək istəyirsiniz?
            </h3>

            <p className="logout-modal-text">
              Hesabınızdan çıxacaqsınız. İstədiyiniz vaxt yenidən daxil ola bilərsiniz.
            </p>

            <div className="logout-modal-actions">
              <button
                className="logout-modal-cancel"
                onClick={() =>
                  setIsLogoutModalOpen(
                    false,
                  )
                }
              >
                Ləğv et
              </button>

              <button
                className="logout-modal-confirm"
                autoFocus
                onClick={() => {
                  setIsLogoutModalOpen(
                    false,
                  );

                  logoutBypassRef.current =
                    true;

                  onLogout();

                  setTimeout(
                    () => {
                      logoutBypassRef.current =
                        false;
                    },
                    1000,
                  );
                }}
              >
                Çıxış et
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {isEmailModalOpen && (
        <div
          className="email-modal-overlay"
          onClick={() =>
            setIsEmailModalOpen(
              false,
            )
          }
        >
          <div
            className="email-modal"
            onClick={(
              e,
            ) =>
              e.stopPropagation()
            }
          >
            <div className="email-modal-header">
              <h3>
                Email list
              </h3>

              <button
                className="email-modal-close"
                onClick={() =>
                  setIsEmailModalOpen(
                    false,
                  )
                }
              >
                ×
              </button>
            </div>

            <div className="email-modal-body">
              <p className="email-modal-hint">
                Tapşırıq siyahısını göndərmək üçün e-poçt ünvanı daxil edin.
              </p>

              <input
                type="email"
                className="email-modal-input"
                placeholder="example@mail.com"
                value={
                  emailInput
                }
                onChange={(
                  e,
                ) =>
                  setEmailInput(
                    e.target
                      .value,
                  )
                }
                autoFocus
              />
            </div>

            <div className="email-modal-footer">
              <button
                className="email-modal-cancel"
                onClick={() =>
                  setIsEmailModalOpen(
                    false,
                  )
                }
              >
                Ləğv et
              </button>

              <button
                className="email-modal-send"
                onClick={() => {
                  const to =
                    emailInput.trim();

                  if (
                    !to
                  ) {
                    return;
                  }

                  const subject =
                    encodeURIComponent(
                      "Tapşırıqlar — tapşırıq siyahısı",
                    );

                  const body =
                    encodeURIComponent(
                      myActiveTasks
                        .map(
                          (
                            t,
                            i,
                          ) => {
                            const dd =
                              t.deadline
                                ? new Date(
                                    t.deadline,
                                  )
                                : null;

                            const ddText =
                              dd &&
                              !isNaN(
                                dd.getTime(),
                              )
                                ? formatDate(
                                    dd,
                                  )
                                : t.deadline;

                            return `${i + 1}. ${
                              t.title
                            }${
                              ddText
                                ? ` (son tarix: ${ddText})`
                                : ""
                            }`;
                          },
                        )
                        .join(
                          "\n",
                        ),
                    );

                  window.location.href =
                    `mailto:${to}?subject=${subject}&body=${body}`;

                  setIsEmailModalOpen(
                    false,
                  );

                  setEmailInput(
                    "",
                  );
                }}
              >
                Göndər
              </button>
            </div>
          </div>
        </div>
      )}

      {contextMenu && (
        <div
          className="task-context-menu"
          style={{
            top: Math.min(
              contextMenu.y,
              window.innerHeight -
                80,
            ),
            left: Math.min(
              contextMenu.x,
              window.innerWidth -
                180,
            ),
          }}
          onContextMenu={(
            e,
          ) =>
            e.preventDefault()
          }
        >
          <button
            className="task-context-item danger"
            onClick={() => {
              handleDeleteTask(
                contextMenu.task.id,
              );

              setContextMenu(
                null,
              );
            }}
          >
            <FaTrash />
            <span>
              Sil
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
