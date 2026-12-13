import { useState, useEffect } from "react";
import {
  FaTasks,
  FaStickyNote,
  FaSignOutAlt,
  FaCog,
  FaUserShield,
  FaArrowRight,
  FaArrowLeft,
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

interface SidebarProps {
  currentUser: User;
  onLogout: () => void;
  activePage: "tasks" | "notes" | "ayarlar";
  onPageChange: (page: "tasks" | "notes" | "ayarlar") => void;
  onGoToAdminPanel?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse: () => void;
}

function Sidebar({
  currentUser,
  onLogout,
  activePage,
  onPageChange,
  onGoToAdminPanel,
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

  const isAdmin =
    currentUser.role === "Admin" || currentUser.role === "DepartmentAdmin";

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
      </nav>

      {/* ===== AŞAĞI ===== */}
      <div className="sidebar-footer">
        {isAdmin && onGoToAdminPanel && (
          <button
            className="sidebar-icon-btn"
            onClick={onGoToAdminPanel}
            title="İdarəetmə"
          >
            <FaUserShield />
          </button>
        )}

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
