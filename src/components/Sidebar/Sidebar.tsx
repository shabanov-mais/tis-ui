import { useState, useEffect } from "react";
import {
  FaTasks,
  FaStickyNote,
  FaSignOutAlt,
  FaCog,
  FaArrowRight,
  FaArrowLeft,
  FaLayerGroup,
  FaUsers,
  FaChartBar,
  FaBullhorn,
  FaBuilding,
  FaHistory,
} from "react-icons/fa";
import { institutionsAPI, mapInstitutionDto, getRoleDisplayName } from "../../services/api";
import "./Sidebar.css";

interface User {
  login: string;
  password: string;
  role: string;
  fullName: string;
  companyId?: string;
  rank?: string;
}

type SidebarPage =
  | "tasks"
  | "notes"
  | "ayarlar"
  | "bolmeler"
  | "users"
  | "performans"
  | "elanlar"
  | "companies"
  | "aktivlik";

interface SidebarProps {
  currentUser: User;
  onLogout: () => void;
  activePage: SidebarPage;
  onPageChange: (page: SidebarPage) => void;
  isCollapsed?: boolean;
  onToggleCollapse: () => void;
}

function Sidebar({
  currentUser,
  onLogout,
  activePage,
  onPageChange,
  isCollapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const [companyLogo, setCompanyLogo] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    if (!currentUser.companyId) return;
    institutionsAPI
      .getAll()
      .then((data: any[]) => {
        const m = (data || [])
          .map(mapInstitutionDto)
          .find((x: any) => x.id === currentUser.companyId);
        if (m?.logo) setCompanyLogo(m.logo);
      })
      .catch(() => {});
  }, [currentUser.companyId]);

  const isSuperAdmin = currentUser.role === "SuperAdmin";
  const isInstitutionAdmin = currentUser.role === "Admin";
  const canManage =
    isSuperAdmin ||
    isInstitutionAdmin ||
    currentUser.role === "DepartmentAdmin";

  const handleLogoutClick = () => {
    onLogout();
  };

  return (
    <>
    <div className={`sidebar ${isCollapsed ? "collapsed" : ""}`}>
      {/* ===== YUXARI HİSSƏ (Logo) ===== */}
      <div className="sidebar-header">
        {!isCollapsed && (
          <div className="sidebar-logo">
            {companyLogo ? (
              <img
                src={companyLogo}
                alt="logo"
                className="sidebar-logo-img"
              />
            ) : (
              <span className="sidebar-logo-text">TİS</span>
            )}
          </div>
        )}
      </div>

      {/* ===== HESAB ===== */}
      <div className="sidebar-account">
        <div className="sidebar-user-avatar">
          {currentUser.fullName.charAt(0).toUpperCase()}
        </div>

        {!isCollapsed && (
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">
              {currentUser.fullName}
            </span>
            <span className="sidebar-user-rol">
              {currentUser.rank || getRoleDisplayName(currentUser.role)}
            </span>
          </div>
        )}
      </div>

      {/* ===== NAVIQASIYA ===== */}
      <nav className="sidebar-nav">
        <div
          className={`sidebar-nav-item ${
            activePage === "tasks" ? "aktiv" : ""
          }`}
          onClick={() => onPageChange("tasks")}
          title="Ümumi tapşırıqlar"
        >
          <FaTasks className="sidebar-nav-icon" />
          {!isCollapsed && (
            <span className="sidebar-nav-label">Ümumi tapşırıqlar</span>
          )}
        </div>

        <div
          className={`sidebar-nav-item ${
            activePage === "notes" ? "aktiv" : ""
          }`}
          onClick={() => onPageChange("notes")}
          title="Şəxsi qeydlərim"
        >
          <FaStickyNote className="sidebar-nav-icon" />
          {!isCollapsed && (
            <span className="sidebar-nav-label">Şəxsi qeydlərim</span>
          )}
        </div>

        <div
          className={`sidebar-nav-item ${
            activePage === "ayarlar" ? "aktiv" : ""
          }`}
          onClick={() => onPageChange("ayarlar")}
          title="Parametrlər"
        >
          <FaCog className="sidebar-nav-icon" />
          {!isCollapsed && (
            <span className="sidebar-nav-label">Parametrlər</span>
          )}
        </div>

        {isSuperAdmin && (
          <div
            className={`sidebar-nav-item ${
              activePage === "companies" ? "aktiv" : ""
            }`}
            onClick={() => onPageChange("companies")}
            title="Müəssisələr"
          >
            <FaBuilding className="sidebar-nav-icon" />
            {!isCollapsed && (
              <span className="sidebar-nav-label">Müəssisələr</span>
            )}
          </div>
        )}

        {(isInstitutionAdmin || isSuperAdmin) && (
          <div
            className={`sidebar-nav-item ${
              activePage === "bolmeler" ? "aktiv" : ""
            }`}
            onClick={() => onPageChange("bolmeler")}
            title="Bölmələr"
          >
            <FaLayerGroup className="sidebar-nav-icon" />
            {!isCollapsed && (
              <span className="sidebar-nav-label">Bölmələr</span>
            )}
          </div>
        )}

        {canManage && (
          <>
            <div
              className={`sidebar-nav-item ${
                activePage === "users" ? "aktiv" : ""
              }`}
              onClick={() => onPageChange("users")}
              title="İstifadəçilər"
            >
              <FaUsers className="sidebar-nav-icon" />
              {!isCollapsed && (
                <span className="sidebar-nav-label">İstifadəçilər</span>
              )}
            </div>

            <div
              className={`sidebar-nav-item ${
                activePage === "performans" ? "aktiv" : ""
              }`}
              onClick={() => onPageChange("performans")}
              title="Performans"
            >
              <FaChartBar className="sidebar-nav-icon" />
              {!isCollapsed && (
                <span className="sidebar-nav-label">Performans</span>
              )}
            </div>

            <div
              className={`sidebar-nav-item ${
                activePage === "elanlar" ? "aktiv" : ""
              }`}
              onClick={() => onPageChange("elanlar")}
              title="Elanlar"
            >
              <FaBullhorn className="sidebar-nav-icon" />
              {!isCollapsed && (
                <span className="sidebar-nav-label">Elanlar</span>
              )}
            </div>
          </>
        )}

        {isSuperAdmin && (
          <div
            className={`sidebar-nav-item ${
              activePage === "aktivlik" ? "aktiv" : ""
            }`}
            onClick={() => onPageChange("aktivlik")}
            title="Aktivlik"
          >
            <FaHistory className="sidebar-nav-icon" />
            {!isCollapsed && (
              <span className="sidebar-nav-label">Aktivlik</span>
            )}
          </div>
        )}
      </nav>

      {/* ===== AŞAĞI ===== */}
      <div className="sidebar-footer">
        <button
          className="sidebar-icon-btn danger"
          onClick={handleLogoutClick}
          title="Çıxış"
        >
          <FaSignOutAlt />
        </button>
      </div>
    </div>

    {/* Sidebar sərhədində ox: yığılanda → (aç), açıq olanda ← (yığ) */}
    <button
      className={`sidebar-expand-edge ${isCollapsed ? "" : "is-open"}`}
      onClick={onToggleCollapse}
      title={isCollapsed ? "Paneli genişləndir" : "Paneli yığ"}
      aria-label={isCollapsed ? "Paneli genişləndir" : "Paneli yığ"}
    >
      {isCollapsed ? <FaArrowRight /> : <FaArrowLeft />}
    </button>
    </>
  );
}

export default Sidebar;
