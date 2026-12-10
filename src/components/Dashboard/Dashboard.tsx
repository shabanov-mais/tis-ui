
import { useState, useEffect, useRef } from "react";
import {
  FaPlus,
  FaRegCircle,
  FaCheckCircle,
  FaTrash,
  FaCircle,
  FaSearch,
  FaEllipsisV,
  FaHome,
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
} from "react-icons/fa";

import Sidebar from "../Sidebar/Sidebar";
import TaskModal from "../TaskModal/TaskModal";
import type { NewTask } from "../TaskModal/TaskModal";
import TaskSidePanel from "../shared/TaskSidePanel";
import NotificationCenter from "../shared/NotificationCenter";
import NoteDetailModal from "../TaskDetailModal/NoteDetailModal";
import ElanBildirisi from "./ElanBildirisi";
import { addLog } from "../shared/logHelper";
import "./Dashboard.css";
import { tasksAPI, notesAPI, getRoleDisplayName } from "../../services/api";
import { appAlert } from "../../services/dialogService";

interface User {
  login: string;
  parol: string;
  rol: string;
  adSoyad: string;
  companyId?: string;
  bolmeId?: string;
}

interface DashboardProps {
  currentUser: User;
  onLogout: () => void;
  onGoToAdminPanel: () => void;
}

interface Note {
  id: string;
  metn: string;
  notlar: string;
  tamamlanib: boolean;
  yaranmaTarixi: string;
  tarixAktiv?: boolean;
  saatAktiv?: boolean;
  tarix?: string;
  saat?: string;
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

function Dashboard({
  currentUser,
  onLogout,
  onGoToAdminPanel,
}: DashboardProps) {
  const [activePage, setActivePage] = useState<
    "tasks" | "notes" | "ayarlar"
  >("tasks");

  const [yeniLogin, setYeniLogin] = useState("");
  const [cariParolLogin, setCariParolLogin] = useState("");
  const [yeniParol, setYeniParol] = useState("");
  const [yeniParolTekrar, setYeniParolTekrar] = useState("");
  const [cariParol, setCariParol] = useState("");

  const [ayarXeta, setAyarXeta] = useState("");
  const [ayarUgurlu, setAyarUgurlu] = useState("");

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [myTasks, setMyTasks] = useState<NewTask[]>([]);
  const [sidePanelTask, setSidePanelTask] = useState<NewTask | null>(null);

  const [completedOpen, setCompletedOpen] = useState(false);
  const [checkingTaskId, setCheckingTaskId] = useState<string | null>(null);

  const [notes, setNotes] = useState<Note[]>([]);
  const [yeniQeyd, setYeniQeyd] = useState("");
  const [isCompletedNotesOpen, setIsCompletedNotesOpen] = useState(false);

  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isNoteDetailOpen, setIsNoteDetailOpen] = useState(false);
  const [fadingNoteId, setFadingNoteId] = useState<string | null>(null);

  const [yeniTapsirig, setYeniTapsirig] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [completedSearch, setCompletedSearch] = useState("");

  const [flashTaskIds, setFlashTaskIds] = useState<Set<string>>(
    new Set(),
  );

  const prevTaskIdsRef = useRef<Set<string>>(new Set());

  const [isInlineAdd, setIsInlineAdd] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem("tis_dark_mode") === "true";
  });

  useEffect(() => {
    localStorage.setItem("tis_dark_mode", String(darkMode));
    document.body.classList.toggle("dark-mode", darkMode);
  }, [darkMode]);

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

    setFlashTaskIds((prev) => new Set([...prev, ...ids]));

    setTimeout(() => {
      setFlashTaskIds((prev) => {
        const next = new Set(prev);

        ids.forEach((id) => next.delete(id));

        return next;
      });
    }, 3000);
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
        const meneQoyulan = task.secilmisShexsler.some(
          (s: any) => s.login === currentUser.login,
        );

        const menimQoydugum =
          task.verenLogin === currentUser.login;

        const nezaretciyem = task.secilmisShexsler.some(
          (s: any) =>
            s.login === currentUser.login && s.nezaretci,
        );

        return meneQoyulan || menimQoydugum || nezaretciyem;
      });

      const isFirstLoad =
        prevTaskIdsRef.current.size === 0;

      const newIds = mine
        .filter(
          (t) => !prevTaskIdsRef.current.has(t.id),
        )
        .map((t) => t.id);

      prevTaskIdsRef.current = new Set(
        mine.map((t) => t.id),
      );

      setMyTasks(mine);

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

        const fresh = mine.find(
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

  useEffect(() => {
    if (sidePanelTask) return;

    const interval = setInterval(
      loadMyTasks,
      8000,
    );

    return () => clearInterval(interval);
  }, [!!sidePanelTask]);

  const handleQuickAddTask = async (
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (
      e.key === "Enter" &&
      yeniTapsirig.trim()
    ) {
      const newTask: NewTask = {
        id: Date.now().toString(),
        tapsirigAdi: yeniTapsirig.trim(),
        qeyd: "",
        veren: currentUser.adSoyad,
        verenLogin: currentUser.login,
        secilmisShexsler: [],
        deadline: "",
        fayllar: [],
        tarix: new Date().toISOString(),
        tamamlanib: false,
      };

      try {
        const finalTask =
          await tasksAPI.create(newTask);

        setMyTasks((prev) => [
          ...prev,
          finalTask,
        ]);

        prevTaskIdsRef.current.add(
          finalTask.id,
        );

        addFlash([finalTask.id]);
      } catch (error) {
        void appAlert(
          error instanceof Error
            ? error.message
            : "Tapşırıq yaradılmadı.",
        );
        return;
      }

      addLog(
        "tapsirig_yarat",
        currentUser.adSoyad,
        currentUser.login,
        `"${newTask.tapsirigAdi}" tapşırığını yaratdı`,
      );

      setYeniTapsirig("");
    }
  };

  const handleSaveTask = async (
    task: NewTask,
  ) => {
    try {
      const finalTask =
        await tasksAPI.create(task);

      setMyTasks((prev) => [
        ...prev,
        finalTask,
      ]);

      prevTaskIdsRef.current.add(
        finalTask.id,
      );

      addFlash([finalTask.id]);
    } catch (error) {
      void appAlert(
        error instanceof Error
          ? error.message
          : "Tapşırıq yaradılmadı.",
      );
      return;
    }

    addLog(
      "tapsirig_yarat",
      currentUser.adSoyad,
      currentUser.login,
      `"${task.tapsirigAdi}" tapşırığını yaratdı`,
    );
  };

  const getSubName = (x: any): string =>
    x?.tapsirigAdi ??
    x?.ad ??
    x?.adi ??
    x?.metn ??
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
      (task as any).altTapsiriglar || [];

    const has = subs.some((x) =>
      Array.isArray(x.oxumamislar) &&
      x.oxumamislar.includes(
        currentUser.login,
      ),
    );

    if (!has) {
      return task;
    }

    return {
      ...task,
      altTapsiriglar: subs.map(
        (x) => ({
          ...x,
          oxumamislar:
            Array.isArray(
              x.oxumamislar,
            )
              ? x.oxumamislar.filter(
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
      (task as any).altTapsiriglar || [];

    if (
      subs.length === 0 ||
      !task.verenLogin ||
      task.verenLogin ===
        currentUser.login
    ) {
      return task;
    }

    let changed = false;

    const updatedSubs =
      subs.map((sub: any) => {
        if (!sub?.tamamlanib) {
          return sub;
        }

        const existing =
          Array.isArray(
            sub.oxumamislar,
          )
            ? sub.oxumamislar
            : [];

        const list =
          new Set<string>(
            existing,
          );

        if (
          !list.has(
            task.verenLogin!,
          )
        ) {
          list.add(
            task.verenLogin!,
          );

          changed = true;

          return {
            ...sub,
            oxumamislar:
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
      altTapsiriglar:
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
        "tapsirig_sil",
        currentUser.adSoyad,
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
    if (task.verenLogin !== currentUser.login || task.tamamlanib) return;

    const hasExecutors = (task.secilmisShexsler || []).some(
      (assignee) => !(assignee as any).melumat,
    );
    if (hasExecutors && task.completionApprovalStatus !== "AwaitingApproval") {
      void appAlert("\u0130cra\u00e7\u0131 tamamlanman\u0131 t\u0259sdiq\u0259 g\u00f6nd\u0259rm\u0259lidir.");
      return;
    }

    setCheckingTaskId(task.id);
    try {
      let updatedTask: NewTask;
      if (hasExecutors) {
        updatedTask = await tasksAPI.reviewCompletion(task.id, true);
      } else {
        await tasksAPI.complete(task.id, true);
        updatedTask = {
          ...task,
          tamamlanib: true,
          tamamlanmaTarixi: new Date().toLocaleDateString("az-AZ"),
          completionApprovalStatus: "Approved",
        };
      }

      setMyTasks((prev) => prev.map((item) => item.id === updatedTask.id ? updatedTask : item));
      setSidePanelTask((current) => current?.id === updatedTask.id ? updatedTask : current);
      addLog(
        "tapsirig_tamamla",
        currentUser.adSoyad,
        currentUser.login,
        `"${task.tapsirigAdi}" tap\u015f\u0131r\u0131\u011f\u0131n\u0131 tamamlad\u0131`,
      );
    } catch (error) {
      void appAlert(error instanceof Error ? error.message : "Tap\u015f\u0131r\u0131q tamamlanmad\u0131.");
    } finally {
      setCheckingTaskId(null);
    }
  };

  const handleTaskCompletionReview = async (
    e: React.MouseEvent,
    task: NewTask,
    approve: boolean,
  ) => {
    e.stopPropagation();
    if (
      task.verenLogin !== currentUser.login ||
      task.completionApprovalStatus !== "AwaitingApproval"
    ) return;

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
      note.tamamlanib
    ) {
      return;
    }

    setFadingNoteId(
      id,
    );

    setTimeout(() => {
      const updated = {
        ...note,
        tamamlanib: true,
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
        yeniQeyd.trim()
      ) {
        const newNote: Note = {
          id:
            Date.now().toString(),
          metn:
            yeniQeyd.trim(),
          notlar: "",
          tamamlanib:
            false,
          yaranmaTarixi:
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

        setYeniQeyd("");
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
      if (task.tarix) {
        const t =
          new Date(
            task.tarix,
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
        a.tecili &&
        !b.tecili
      ) {
        return -1;
      }

      if (
        !a.tecili &&
        b.tecili
      ) {
        return 1;
      }

      if (
        a.tecili &&
        b.tecili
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

      const aYox =
        a.secilmisShexsler
          .length ===
        0;

      const bYox =
        b.secilmisShexsler
          .length ===
        0;

      if (
        aYox &&
        !bYox
      ) {
        return 1;
      }

      if (
        !aYox &&
        bYox
      ) {
        return -1;
      }

      if (
        aYox &&
        bYox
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

      const aIs1Gun =
        aDate &&
        aDate <=
          tomorrow;

      const bIs1Gun =
        bDate &&
        bDate <=
          tomorrow;

      if (
        aIs1Gun &&
        !bIs1Gun
      ) {
        return -1;
      }

      if (
        !aIs1Gun &&
        bIs1Gun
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

  const sortTasks =
    (
      list: NewTask[],
    ): NewTask[] => {
      if (
        sortBy ===
        "default"
      ) {
        return [
          ...list,
        ].sort(
          defaultSort,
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
            a.tapsirigAdi.localeCompare(
              b.tapsirigAdi,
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

      return copy;
    };

  const matchesTaskSearch = (
    task: NewTask,
    search: string,
  ) => {
    const query = search.trim().toLocaleLowerCase("az-AZ");
    if (!query) return true;

    return (
      task.tapsirigAdi.toLocaleLowerCase("az-AZ").includes(query) ||
      (task.altTapsiriglar || []).some((subTask) =>
        subTask.ad.toLocaleLowerCase("az-AZ").includes(query),
      )
    );
  };

  const getSubTaskAssigneeInitials = (subTask: any) => {
    const assignees = Array.isArray(subTask.icracilar)
      ? subTask.icracilar
      : subTask.icraciAd
        ? [{ ad: subTask.icraciAd }]
        : [];

    return assignees
      .map((assignee: any) => {
        const parts = String(assignee.ad || assignee.adSoyad || "")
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
            !task.tamamlanib,
        )
        .filter((task) => matchesTaskSearch(task, activeSearch)),
    );

  useEffect(() => {
    const unreadCount =
      myActiveTasks.filter(
        (task) =>
          (
            task.oxumamislar ||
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
        task.tamamlanib,
    );

  const filteredCompletedTasks =
    sortTasks(
      myCompletedTasks.filter(
        (task) => matchesTaskSearch(task, completedSearch),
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
          const name = person.adSoyad || person.ad || "";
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
      const people = task.hazirkiIcracilar?.length
        ? task.hazirkiIcracilar
        : task.secilmisShexsler || [];
      const completionStatus = task.completionApprovalStatus || "NotSubmitted";
      const status = task.tamamlanib || completionStatus === "Approved"
        ? "Tamamlanıb"
        : completionStatus === "AwaitingApproval"
          ? "Tamamlanma üçün rəhbərə təqdim edilib"
          : completionStatus === "Returned"
            ? "Düzəliş tələb olunur"
            : people.some((person) => person.status === "icrada")
              ? "İcradadır"
              : "İcraya başlanmayıb";
      const subtasks = task.altTapsiriglar || [];

      taskRows.push([
        task.id,
        task.tapsirigAdi,
        status,
        approvalLabel(task.completionApprovalStatus),
        task.veren || task.verenLogin,
        listAssignees(people),
        dateValue(task.deadline),
        dateValue(task.tarix),
        dateValue(task.tamamlanmaTarixi),
        task.tecili ? "Bəli" : "Xeyr",
        task.qeyd,
        subtasks.length,
        (task.fayllar || []).map((file) => file.name).join(", "),
      ]);

      subtasks.forEach((subtask) => {
        const subtaskAssignees = Array.isArray(subtask.icracilar)
          ? subtask.icracilar
          : subtask.icraciAd
            ? [{ ad: subtask.icraciAd, login: subtask.icraciLogin }]
            : [];
        subTaskRows.push([
          task.id,
          task.tapsirigAdi,
          subtask.id,
          subtask.ad,
          subtask.tamamlanib ? "Tamamlanıb" : "Tamamlanmayıb",
          approvalLabel(subtask.approvalStatus),
          subtaskAssignees
            .map((person) => person.login
              ? `${person.ad} (${person.login})`
              : person.ad)
            .join(", "),
          subtask.tamamlayanLogin
            ? `${subtask.tamamlayanAd || ""} (${subtask.tamamlayanLogin})`
            : subtask.tamamlayanAd,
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
        !n.tamamlanib,
    );

  const completedNotes =
    notes.filter(
      (n) =>
        n.tamamlanib,
    );

  const renderTaskMeta = (
    task: NewTask,
    part:
      | "right"
      | "sub",
  ) => {
    const assignedPeople: any[] =
      task.hazirkiIcracilar?.length
        ? task.hazirkiIcracilar
        : task.secilmisShexsler ?? [];
    const lastRouteRecipients = task.routingHistory?.length
      ? task.routingHistory[task.routingHistory.length - 1].recipients
          .filter((recipient) => !recipient.isInformationOnly)
      : [];
    const lastRouteRecipient = lastRouteRecipients[lastRouteRecipients.length - 1];
    const people: any[] = lastRouteRecipient
      ? [
          assignedPeople.find((person) =>
            person.login === lastRouteRecipient.login ||
            person.id === lastRouteRecipient.userId,
          ) || {
            login: lastRouteRecipient.login,
            adSoyad: lastRouteRecipient.fullName,
            status: "gozlenir",
          },
        ]
      : assignedPeople.slice(-1);

    const subs: any[] =
      task.altTapsiriglar ||
      [];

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
                    x.tamamlanib,
                ).length
              }{" "}
              of{" "}
              {
                subs.length
              }
            </span>
          </div>

          <div className="task-subs">
            {subs.map(
              (
                x: any,
                i: number,
              ) => {
                const done =
                  !!x.tamamlanib;

                const unseen =
                  done &&
                  Array.isArray(
                    x.oxumamislar,
                  ) &&
                  x.oxumamislar.includes(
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
                        {getSubName(x)}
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
          !task.tamamlanib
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

    const MAX_VISIBLE =
      3;

    const visible =
      people.slice(
        0,
        MAX_VISIBLE,
      );

    const hidden =
      people.slice(
        MAX_VISIBLE,
      );

    return (
      <div className="task-meta">
        <div
          className="task-people"
          title="Hazırda icra edənlər"
        >
          {visible.map(
            (s) => (
              <span
                key={
                  s.login
                }
                className={`task-icraci-chip status-${
                  s.status ||
                  "gozlenir"
                }`}
                title={`${s.adSoyad}${
                  s.nezaretci
                    ? " (nəzarətçi)"
                    : ""
                }`}
              >
                <span className="icraci-avatar">
                  {(
                    s.adSoyad ||
                    "?"
                  )
                    .charAt(
                      0,
                    )
                    .toUpperCase()}
                </span>

                <span className="icraci-name">
                  {s.adSoyad}
                </span>

                {s.nezaretci && (
                  <span className="nezaretci-n">
                    N
                  </span>
                )}
              </span>
            ),
          )}

          {hidden.length >
            0 && (
            <span
              className="icraci-more"
              title={hidden
                .map(
                  (s) =>
                    s.adSoyad,
                )
                .join(
                  ", ",
                )}
            >
              +
              {
                hidden.length
              }
            </span>
          )}
        </div>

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
        onGoToAdminPanel={
          onGoToAdminPanel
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
              | "ayarlar",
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
        {activePage ===
          "tasks" && (
          <section className="bolme">
            <div className="baslig-sira">
              <div className="page-title-area">
                <h2 className="page-title-with-icon">
                  <FaHome className="page-title-icon" />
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
                          task.tecili
                            ? " tecili"
                            : ""
                        }${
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
                            task.verenLogin !==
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
                              task.verenLogin === currentUser.login &&
                              task.completionApprovalStatus === "AwaitingApproval"
                                ? " approval-hover"
                                : ""
                            }`}
                            onClick={(e) => {
                              if (
                                task.verenLogin === currentUser.login &&
                                task.completionApprovalStatus === "AwaitingApproval"
                              ) {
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
                            ) : task.verenLogin === currentUser.login &&
                              task.completionApprovalStatus === "AwaitingApproval" ? (
                              <>
                                <FaRegCircle className="checkbox-icon clickable-check" />
                                <div className="task-approval-hover-actions">
                                  <button
                                    type="button"
                                    className="task-approval-action reject"
                                    title="Düzəlişə qaytar"
                                    aria-label="Düzəlişə qaytar"
                                    onClick={(e) => handleTaskCompletionReview(e, task, false)}
                                  >
                                    <FaTimes />
                                  </button>
                                  <button
                                    type="button"
                                    className="task-approval-action approve"
                                    title="Təsdiqlə"
                                    aria-label="Təsdiqlə"
                                    onClick={(e) => handleTaskCompletionReview(e, task, true)}
                                  >
                                    <FaCheck />
                                  </button>
                                </div>
                              </>
                            ) : (
                              <FaRegCircle
                                className={`checkbox-icon${
                                  task.verenLogin ===
                                  currentUser.login
                                    ? " clickable-check"
                                    : ""
                                }`}
                              />
                            )}
                          </div>

                          <div className="task-main">
                            <span className="task-title">
                              {
                                task.tapsirigAdi
                              }
                            </span>

                          </div>

                          <div className="task-header-right">
                            {(
                              task.oxumamislar ||
                              []
                            ).includes(
                              currentUser.login,
                            ) && (
                              <span
                                className="task-yeni-mesaj-badge"
                                title="Yeni mesaj"
                              >
                                Yeni mesaj
                              </span>
                            )}

                            {renderTaskMeta(
                              task,
                              "right",
                            )}

                            <span
                              className={`task-star${
                                task.tecili
                                  ? " aktiv"
                                  : ""
                              }${
                                task.verenLogin !==
                                currentUser.login
                                  ? " disabled"
                                  : ""
                              }`}
                              onClick={(
                                e,
                              ) => {
                                e.stopPropagation();

                                if (
                                  task.verenLogin !==
                                  currentUser.login
                                ) {
                                  return;
                                }

                                handleUpdateTask(
                                  {
                                    ...task,
                                    tecili:
                                      !task.tecili,
                                  },
                                );
                              }}
                              onDoubleClick={(
                                e,
                              ) =>
                                e.stopPropagation()
                              }
                            >
                              {task.tecili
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
                                  task.verenLogin !==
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
                                      task.verenLogin !==
                                      currentUser.login
                                    ) {
                                      return;
                                    }

                                    const restored =
                                      {
                                        ...task,
                                        tamamlanib:
                                          false,
                                        tamamlanmaTarixi:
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
                                      task.tapsirigAdi
                                    }
                                  </span>
                                </div>

                                <div className="task-header-right">
                                  {renderTaskMeta(
                                    task,
                                    "right",
                                  )}

                                  <span className="task-star disabled">
                                    ☆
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
                        yeniTapsirig
                      }
                      onChange={(
                        e,
                      ) =>
                        setYeniTapsirig(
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
                          setYeniTapsirig(
                            "",
                          );

                          setIsInlineAdd(
                            false,
                          );
                        }
                      }}
                      onBlur={() => {
                        if (
                          !yeniTapsirig.trim()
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
                    yeniQeyd
                  }
                  onChange={(
                    e,
                  ) =>
                    setYeniQeyd(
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
                        note.metn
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
                                note.metn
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
                      {currentUser.adSoyad
                        .charAt(
                          0,
                        )
                        .toUpperCase()}
                    </div>

                    <div className="ayar-profil-info">
                      <span className="ayar-profil-ad">
                        {
                          currentUser.adSoyad
                        }
                      </span>

                      <span className="ayar-profil-rol">
                        {
                          getRoleDisplayName(currentUser.rol)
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
                          cariParolLogin
                        }
                        onChange={(
                          e,
                        ) =>
                          setCariParolLogin(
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
                          yeniLogin
                        }
                        onChange={(
                          e,
                        ) =>
                          setYeniLogin(
                            e.target
                              .value,
                          )
                        }
                      />
                    </div>

                    {ayarXeta &&
                      ayarXeta.includes(
                        "login",
                      ) && (
                        <p className="ayar-error">
                          {
                            ayarXeta
                          }
                        </p>
                      )}

                    <button
                      className="ayar-btn"
                      onClick={async () => {
                        if (
                          !cariParolLogin.trim()
                        ) {
                          setAyarXeta(
                            "login: Cari parolu daxil edin",
                          );

                          return;
                        }

                        if (
                          !yeniLogin.trim()
                        ) {
                          setAyarXeta(
                            "login: Yeni login daxil edin",
                          );

                          return;
                        }

                        setAyarXeta(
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
                              cariParolLogin.trim(),
                              yeniLogin.trim(),
                              undefined,
                            );

                          if (
                            res?.token
                          ) {
                            setToken(
                              res.token,
                            );
                          }

                          setAyarUgurlu(
                            "login",
                          );

                          setYeniLogin(
                            "",
                          );

                          setCariParolLogin(
                            "",
                          );

                          setTimeout(
                            () =>
                              setAyarUgurlu(
                                "",
                              ),
                            3000,
                          );
                        } catch (
                          err: any
                        ) {
                          setAyarXeta(
                            "login: " +
                              (err.message ||
                                "Xəta"),
                          );
                        }
                      }}
                    >
                      {ayarUgurlu ===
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
                          cariParol
                        }
                        onChange={(
                          e,
                        ) =>
                          setCariParol(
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
                          yeniParol
                        }
                        onChange={(
                          e,
                        ) =>
                          setYeniParol(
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
                          yeniParolTekrar
                        }
                        onChange={(
                          e,
                        ) =>
                          setYeniParolTekrar(
                            e.target
                              .value,
                          )
                        }
                      />
                    </div>

                    {ayarXeta &&
                      ayarXeta.includes(
                        "parol",
                      ) && (
                        <p className="ayar-error">
                          {
                            ayarXeta
                          }
                        </p>
                      )}

                    <button
                      className="ayar-btn"
                      onClick={async () => {
                        if (
                          !cariParol.trim()
                        ) {
                          setAyarXeta(
                            "parol: Cari parolu daxil edin",
                          );

                          return;
                        }

                        if (
                          !yeniParol.trim()
                        ) {
                          setAyarXeta(
                            "parol: Yeni parolu daxil edin",
                          );

                          return;
                        }

                        if (
                          yeniParol !==
                          yeniParolTekrar
                        ) {
                          setAyarXeta(
                            "parol: Parollar uyğun gəlmir",
                          );

                          return;
                        }

                        setAyarXeta(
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
                              cariParol.trim(),
                              undefined,
                              yeniParol.trim(),
                            );

                          if (
                            res?.token
                          ) {
                            setToken(
                              res.token,
                            );
                          }

                          setAyarUgurlu(
                            "parol",
                          );

                          setCariParol(
                            "",
                          );

                          setYeniParol(
                            "",
                          );

                          setYeniParolTekrar(
                            "",
                          );

                          setTimeout(
                            () =>
                              setAyarUgurlu(
                                "",
                              ),
                            3000,
                          );
                        } catch (
                          err: any
                        ) {
                          setAyarXeta(
                            "parol: " +
                              (err.message ||
                                "Xəta"),
                          );
                        }
                      }}
                    >
                      {ayarUgurlu ===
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

      <ElanBildirisi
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

      {isLogoutModalOpen && (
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
        </div>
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
                              t.tapsirigAdi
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
