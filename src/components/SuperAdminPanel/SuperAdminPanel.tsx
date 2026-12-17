import { useState, useEffect } from "react";
import {
  FaPlus,
  FaTrash,
  FaSignOutAlt,
  FaBuilding,
  FaUsers,
  FaLayerGroup,
  FaEye,
  FaEyeSlash,
  FaKey,
  FaChartBar,
  FaBullhorn,
  FaHistory,
  FaPencilAlt,
  FaCheck,
  FaTimes,
} from "react-icons/fa";
import type { Company, User, Department } from "../../services/dataService";
import {
  institutionsAPI,
  departmentsAPI,
  usersAPI,
  authAPI,
  mapInstitutionDto,
  mapDepartmentDto,
  mapUserDto,
  getRoleDisplayName,
} from "../../services/api";
import "./SuperAdminPanel.css";
import StatsCards from "../shared/StatsCards";
import PerformancePanel from "../shared/PerformancePanel";
import AnnouncementPanel from "../shared/AnnouncementPanel";
import ActivityLog from "../shared/ActivityLog";
import { addLog } from "../shared/logHelper";
import { appConfirm } from "../../services/dialogService";
import RankSelect from "../shared/RankSelect";

interface SuperAdminPanelProps {
  currentUser: User;
  onLogout: () => void;
  embedded?: boolean;
  activePage?: "companies" | "bolmeler" | "users" | "performans" | "elanlar" | "aktivlik";
  onActivePageChange?: (page: "companies" | "bolmeler" | "users" | "performans" | "elanlar" | "aktivlik") => void;
}

const generateCredentials = (fullName: string) => {
  const parts = fullName.trim().split(" ");
  if (parts.length < 2) return { login: "", password: "" };
  const firstName = parts[0];
  const lastName = parts[1];
  const login = (firstName.charAt(0) + "." + lastName)
    .toLowerCase()
    .replace(/ə/g, "e")
    .replace(/ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .replace(/Ə/g, "e")
    .replace(/Ş/g, "s")
    .replace(/Ç/g, "c")
    .replace(/Ğ/g, "g")
    .replace(/Ü/g, "u")
    .replace(/Ö/g, "o");
  const password =
    lastName.charAt(0).toUpperCase() + lastName.slice(1).toLowerCase() + "123";
  return { login, password };
};

function SuperAdminPanel({ currentUser, onLogout, embedded = false, activePage: controlledPage, onActivePageChange }: SuperAdminPanelProps) {
  type PageType =
    | "companies"
    | "users"
    | "bolmeler"
    | "performans"
    | "elanlar"
    | "aktivlik";
  const [uncontrolledPage, setUncontrolledPage] = useState<PageType>("companies");
  const activePage = controlledPage ?? uncontrolledPage;
  const setActivePage = (page: PageType) => {
    setUncontrolledPage(page);
    onActivePageChange?.(page);
  };
  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  // Müəssisə formu
  const [newCompanyName, setNewCompanyName] = useState("");
  const [newCompanyAdminLogin, setNewCompanyAdminLogin] = useState("");
  const [newCompanyAdminPassword, setNewCompanyAdminPassword] = useState("");
  const [newCompanyAdminFullName, setNewCompanyAdminFullName] = useState("");
  const [newCompanyLogo, setNewCompanyLogo] = useState<string | undefined>(
    undefined,
  );

  // Müəssisə redaktə
  const [editCompanyId, setEditCompanyId] = useState<string | null>(null);
  const [editCompanyName, setEditCompanyName] = useState("");
  const [editCompanyLogo, setEditCompanyLogo] = useState<string | undefined>(
    undefined,
  );

  // Bölmə formu
  const [newDepartmentName, setNewDepartmentName] = useState("");
  const [newDepartmentCompanyId, setNewDepartmentCompanyId] = useState("");
  const [newDepartmentAdminLogin, setNewDepartmentAdminLogin] = useState("");
  const [newDepartmentAdminPassword, setNewDepartmentAdminPassword] = useState("");
  const [newDepartmentAdminFullName, setNewDepartmentAdminFullName] = useState("");

  // Bölmə redaktə
  const [editingDepartmentId, setEditingDepartmentId] = useState<string | null>(null);
  const [editDepartmentName, setEditDepartmentName] = useState("");

  // İstifadəçi formu
  const [newUserLogin, setNewUserLogin] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserFullName, setNewUserFullName] = useState("");
  const [newUserFatherName, setNewUserFatherName] = useState("");
  const [newUserRank, setNewUserRank] = useState("");
  const [newUserPosition, setNewUserPosition] = useState("");
  const [newUserRole, setNewUserRole] = useState("Employee");
  const [newUserCompanyId, setNewUserCompanyId] = useState("");
  const [newUserDepartmentId, setNewUserDepartmentId] = useState("");

  // İstifadəçi redaktə
  const [editingUserLogin, setEditingUserLogin] = useState<string | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editFatherName, setEditFatherName] = useState("");
  const [editRank, setEditRank] = useState("");
  const [editPosition, setEditPosition] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [visiblePasswords, setVisiblePasswords] = useState<string[]>([]);
  const [passwordEditingLogin, setPasswordEditingLogin] = useState<string | null>(
    null,
  );
  const [newPassword, setNewPassword] = useState("");

  const loadData = async () => {
    try {
      const [mData, bData, uData] = await Promise.all([
        institutionsAPI.getAll(),
        departmentsAPI.getAll(),
        usersAPI.getAll(),
      ]);
      setCompanies((mData || []).map(mapInstitutionDto) as Company[]);
      setDepartments((bData || []).map(mapDepartmentDto) as Department[]);
      setUsers((uData || []).map(mapUserDto) as User[]);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 3000);
  };

  const handleAddCompany = async () => {
    if (
      !newCompanyName.trim() ||
      !newCompanyAdminLogin.trim() ||
      !newCompanyAdminPassword.trim() ||
      !newCompanyAdminFullName.trim()
    ) {
      setError("Bütün sahələri doldurun");
      return;
    }
    try {
      await institutionsAPI.create({
        name: newCompanyName.trim(),
        adminFullName: newCompanyAdminFullName.trim(),
        adminUsername: newCompanyAdminLogin.trim(),
        adminPassword: newCompanyAdminPassword.trim(),
        logo: newCompanyLogo,
      });
      setNewCompanyName("");
      setNewCompanyAdminLogin("");
      setNewCompanyAdminPassword("");
      setNewCompanyAdminFullName("");
      setNewCompanyLogo(undefined);
      setError("");
      addLog(
        "institution_created",
        currentUser.fullName,
        currentUser.login,
        `"${newCompanyName}" müəssisəsini yaratdı`,
      );
      showSuccess("Müəssisə uğurla yaradıldı");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Xəta baş verdi");
    }
  };

  const handleDeleteCompany = async (companyId: string) => {
    const targetCompany = companies.find((c) => c.id === companyId);
    try {
      await institutionsAPI.delete(companyId);
      addLog(
        "institution_deleted",
        currentUser.fullName,
        currentUser.login,
        `"${targetCompany?.name || companyId}" müəssisəsini sildi`,
      );
      showSuccess("Müəssisə silindi");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Xəta baş verdi");
    }
  };

  const handleEditCompany = async (companyId: string) => {
    try {
      await institutionsAPI.update(companyId, {
        name: editCompanyName,
        logo: editCompanyLogo !== undefined ? editCompanyLogo : undefined,
      });
      setEditCompanyId(null);
      setEditCompanyName("");
      setEditCompanyLogo(undefined);
      showSuccess("Müəssisə uğurla yeniləndi");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Xəta baş verdi");
    }
  };

  const handleAddDepartment = async () => {
    if (
      !newDepartmentName.trim() ||
      !newDepartmentCompanyId ||
      !newDepartmentAdminLogin.trim() ||
      !newDepartmentAdminPassword.trim() ||
      !newDepartmentAdminFullName.trim()
    ) {
      setError("Bütün sahələri doldurun");
      return;
    }
    try {
      await departmentsAPI.create({
        name: newDepartmentName.trim(),
        institutionId: newDepartmentCompanyId,
        adminFullName: newDepartmentAdminFullName.trim(),
        adminUsername: newDepartmentAdminLogin.trim(),
        adminPassword: newDepartmentAdminPassword.trim(),
      });
      setNewDepartmentName("");
      setNewDepartmentCompanyId("");
      setNewDepartmentAdminLogin("");
      setNewDepartmentAdminPassword("");
      setNewDepartmentAdminFullName("");
      setError("");
      addLog(
        "department_created",
        currentUser.fullName,
        currentUser.login,
        `"${newDepartmentName}" bölməsini yaratdı`,
      );
      showSuccess("Bölmə uğurla yaradıldı");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Xəta baş verdi");
    }
  };

  const handleDeleteDepartment = async (departmentId: string) => {
    try {
      await departmentsAPI.delete(departmentId);
      showSuccess("Bölmə silindi");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Xəta baş verdi");
    }
  };

  const handleEditDepartment = async (departmentId: string) => {
    if (!editDepartmentName.trim()) return;
    try {
      await departmentsAPI.update(departmentId, { name: editDepartmentName.trim() });
      setEditingDepartmentId(null);
      setEditDepartmentName("");
      showSuccess("Bölmə adı dəyişdirildi");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Xəta baş verdi");
    }
  };

  const handleAddUser = async () => {
    if (
      !newUserLogin.trim() ||
      !newUserPassword.trim() ||
      !newUserFullName.trim() ||
      !newUserCompanyId
    ) {
      setError("Bütün məcburi sahələri doldurun");
      return;
    }
    if (users.find((u) => u.login === newUserLogin.trim())) {
      setError("Bu login artıq istifadə olunub");
      return;
    }
    try {
      await authAPI.register({
        fullName: newUserFullName.trim(),
        username: newUserLogin.trim(),
        password: newUserPassword.trim(),
        role: newUserRole,
        fatherName: newUserFatherName.trim(),
        rank: newUserRank,
        position: newUserPosition.trim(),
        institutionId: newUserCompanyId || null,
        departmentId: newUserDepartmentId || null,
      });
      setNewUserLogin("");
      setNewUserPassword("");
      setNewUserFullName("");
      setNewUserFatherName("");
      setNewUserRank("");
      setNewUserPosition("");
      setNewUserRole("Employee");
      setNewUserCompanyId("");
      setNewUserDepartmentId("");
      setError("");
      addLog(
        "user_created",
        currentUser.fullName,
        currentUser.login,
        `"${newUserFullName}" istifadəçisini yaratdı`,
      );
      showSuccess("İstifadəçi uğurla yaradıldı");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Xəta baş verdi");
    }
  };

  const handleDeleteUser = async (login: string) => {
    const targetUser = users.find((u) => u.login === login);
    if (!targetUser?.id) return;
    if (
      !(await appConfirm(
        `"${targetUser.fullName}" (${targetUser.login}) istifadəçisini silmək istədiyinizdən əminsiniz? Bu əməliyyat geri qaytarılmır.`,
      ))
    ) {
      return;
    }
    try {
      await usersAPI.delete(targetUser.id);
      addLog(
        "user_deleted",
        currentUser.fullName,
        currentUser.login,
        `"${targetUser.fullName}" istifadəçisini sildi`,
      );
      showSuccess("İstifadəçi silindi");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Xəta baş verdi");
    }
  };

  const handleEditUser = async (login: string) => {
    const user = users.find((u) => u.login === login);
    if (!user?.id) return;
    try {
      await usersAPI.update(user.id, {
        fullName: editFullName.trim() || user.fullName,
        role: user.role,
        fatherName: editFatherName.trim() || user.fatherName || "",
        rank: editRank.trim() || user.rank || "",
        position: editPosition.trim() || user.position || "",
      });
      setEditingUserLogin(null);
      showSuccess("İstifadəçi yeniləndi");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Xəta baş verdi");
    }
  };

  const togglePasswordVisibility = (login: string) => {
    setVisiblePasswords((prev) =>
      prev.includes(login) ? prev.filter((l) => l !== login) : [...prev, login],
    );
  };

  const handleChangePassword = async (login: string) => {
    if (!newPassword.trim()) {
      setError("Yeni parolu daxil edin");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError("Parollar uyğun gəlmir");
      return;
    }
    const user = users.find((u) => u.login === login);
    if (!user?.id) {
      setError("İstifadəçi tapılmadı");
      return;
    }
    try {
      await usersAPI.update(user.id, {
        fullName: user.fullName,
        role: user.role,
        newPassword: newPassword.trim(),
      });
      setPasswordEditingLogin(null);
      setNewPassword("");
      setConfirmNewPassword("");
      setError("");
      showSuccess("Parol uğurla dəyişdirildi");
    } catch (err: any) {
      setError(err.message || "Xəta baş verdi");
    }
  };

  return (
    <div className={`sa-container${embedded ? " embedded" : ""}`}>
      <div className="sa-sidebar">
        <div className="sa-logo">TİS</div>
        <div className="sa-logo-sub">Super Admin</div>
        <nav className="sa-nav">
          <button
            className={`sa-nav-btn ${activePage === "companies" ? "aktiv" : ""}`}
            onClick={() => setActivePage("companies")}
          >
            <FaBuilding /> Müəssisələr
          </button>
          <button
            className={`sa-nav-btn ${activePage === "bolmeler" ? "aktiv" : ""}`}
            onClick={() => setActivePage("bolmeler")}
          >
            <FaLayerGroup /> Bölmələr
          </button>
          <button
            className={`sa-nav-btn ${activePage === "users" ? "aktiv" : ""}`}
            onClick={() => setActivePage("users")}
          >
            <FaUsers /> İstifadəçilər
          </button>
          <button
            className={`sa-nav-btn ${activePage === "performans" ? "aktiv" : ""}`}
            onClick={() => setActivePage("performans")}
          >
            <FaChartBar /> Performans
          </button>
          <button
            className={`sa-nav-btn ${activePage === "elanlar" ? "aktiv" : ""}`}
            onClick={() => setActivePage("elanlar")}
          >
            <FaBullhorn /> Elanlar
          </button>
          <button
            className={`sa-nav-btn ${activePage === "aktivlik" ? "aktiv" : ""}`}
            onClick={() => setActivePage("aktivlik")}
          >
            <FaHistory /> Aktivlik
          </button>
        </nav>
        <button className="sa-logout" onClick={onLogout}>
          <FaSignOutAlt /> Çıxış
        </button>
      </div>

      <div className="sa-content">
        {/* MÜƏSSİSƏLƏR */}
        {activePage === "companies" && (
          <div className="sa-page">
            <h2 className="sa-page-title">Müəssisələr</h2>
            <StatsCards currentUser={currentUser} />
            <div className="sa-card">
              <h3 className="sa-card-title">Yeni müəssisə yarat</h3>
              <div className="sa-form-grid">
                <div className="sa-form-group">
                  <label>Müəssisə adı *</label>
                  <input
                    type="text"
                    value={newCompanyName}
                    onChange={(e) => setNewCompanyName(e.target.value)}
                    placeholder="Müəssisənin adı"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Müəssisə rəhbəri adı soyadı *</label>
                  <input
                    type="text"
                    value={newCompanyAdminFullName}
                    onChange={(e) => setNewCompanyAdminFullName(e.target.value)}
                    placeholder="Ad Soyad"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Müəssisə rəhbəri login *</label>
                  <input
                    type="text"
                    value={newCompanyAdminLogin}
                    onChange={(e) => setNewCompanyAdminLogin(e.target.value)}
                    placeholder="Login"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Müəssisə rəhbəri parol *</label>
                  <input
                    type="password"
                    value={newCompanyAdminPassword}
                    onChange={(e) => setNewCompanyAdminPassword(e.target.value)}
                    placeholder="Parol"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Logo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () =>
                        setNewCompanyLogo(reader.result as string);
                      reader.readAsDataURL(file);
                    }}
                  />
                  {newCompanyLogo && (
                    <img
                      src={newCompanyLogo}
                      alt="logo"
                      className="sa-logo-preview"
                    />
                  )}
                </div>
              </div>
              {error && activePage === "companies" && (
                <p className="sa-xeta">{error}</p>
              )}
              {successMessage && <p className="sa-ugurlu">{successMessage}</p>}
              <button className="sa-btn-primary" onClick={handleAddCompany}>
                <FaPlus /> Müəssisə yarat
              </button>
            </div>

            <div className="sa-list">
              {companies.length === 0 ? (
                <p className="sa-bos">Hələ müəssisə yoxdur</p>
              ) : (
                companies.map((c) => (
                  <div key={c.id} className="sa-list-item">
                    <div className="sa-list-item-info">
                      <div className="sa-list-item-top">
                        {(c as any).logo && (
                          <img
                            src={(c as any).logo}
                            alt="logo"
                            className="sa-company-logo-thumb"
                          />
                        )}
                        <span className="sa-list-item-ad">{c.name}</span>
                      </div>
                      <span className="sa-list-item-meta">
                        Müəssisə rəhbəri: {c.adminLogin} • {c.createdAt}
                      </span>
                      <span className="sa-list-item-meta">
                        {departments.filter((b) => b.companyId === c.id).length}{" "}
                        bölmə •{" "}
                        {users.filter((u) => u.companyId === c.id).length}{" "}
                        istifadəçi
                      </span>
                      {editCompanyId === c.id && (
                        <div className="sa-edit-form">
                          <input
                            type="text"
                            value={editCompanyName}
                            onChange={(e) => setEditCompanyName(e.target.value)}
                            placeholder="Müəssisə adı"
                            className="sa-edit-input"
                          />
                          <div className="sa-form-group">
                            <label>Logo dəyiş</label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const reader = new FileReader();
                                reader.onload = () =>
                                  setEditCompanyLogo(reader.result as string);
                                reader.readAsDataURL(file);
                              }}
                            />
                            {editCompanyLogo && (
                              <img
                                src={editCompanyLogo}
                                alt="logo"
                                className="sa-logo-preview"
                              />
                            )}
                            {!editCompanyLogo && (c as any).logo && (
                              <div className="sa-edit-logo-row">
                                <img
                                  src={(c as any).logo}
                                  alt="mövcud logo"
                                  className="sa-logo-preview"
                                />
                                <button
                                  className="sa-btn-cancel sa-btn-sm"
                                  onClick={() => setEditCompanyLogo("")}
                                >
                                  Loqonu sil
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="sa-edit-actions">
                            <button
                              className="sa-btn-primary sa-btn-sm"
                              onClick={() => handleEditCompany(c.id)}
                            >
                              <FaCheck /> Yadda saxla
                            </button>
                            <button
                              className="sa-btn-cancel sa-btn-sm"
                              onClick={() => {
                                setEditCompanyId(null);
                                setEditCompanyName("");
                                setEditCompanyLogo(undefined);
                                setError("");
                              }}
                            >
                              <FaTimes /> Ləğv et
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="sa-item-actions">
                      <button
                        className="sa-btn-edit"
                        onClick={() => {
                          setEditCompanyId(c.id);
                          setEditCompanyName(c.name);
                          setEditCompanyLogo(undefined);
                          setError("");
                        }}
                        title="Redaktə et"
                      >
                        <FaPencilAlt />
                      </button>
                      <button
                        className="sa-btn-delete"
                        onClick={() => handleDeleteCompany(c.id)}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* BÖLMƏLƏR */}
        {activePage === "bolmeler" && (
          <div className="sa-page">
            <h2 className="sa-page-title">Bölmələr</h2>
            <div className="sa-card">
              <h3 className="sa-card-title">Yeni bölmə yarat</h3>
              <div className="sa-form-grid">
                <div className="sa-form-group">
                  <label>Müəssisə *</label>
                  <select
                    value={newDepartmentCompanyId}
                    onChange={(e) => setNewDepartmentCompanyId(e.target.value)}
                  >
                    <option value="">Müəssisə seçin</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sa-form-group">
                  <label>Bölmə adı *</label>
                  <input
                    type="text"
                    value={newDepartmentName}
                    onChange={(e) => setNewDepartmentName(e.target.value)}
                    placeholder="Bölmənin adı"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Bölmə rəhbəri adı soyadı *</label>
                  <input
                    type="text"
                    value={newDepartmentAdminFullName}
                    onChange={(e) => setNewDepartmentAdminFullName(e.target.value)}
                    placeholder="Ad Soyad"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Bölmə rəhbəri login *</label>
                  <input
                    type="text"
                    value={newDepartmentAdminLogin}
                    onChange={(e) => setNewDepartmentAdminLogin(e.target.value)}
                    placeholder="Login"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Bölmə rəhbəri parol *</label>
                  <input
                    type="password"
                    value={newDepartmentAdminPassword}
                    onChange={(e) => setNewDepartmentAdminPassword(e.target.value)}
                    placeholder="Parol"
                  />
                </div>
              </div>
              {error && activePage === "bolmeler" && (
                <p className="sa-xeta">{error}</p>
              )}
              {successMessage && <p className="sa-ugurlu">{successMessage}</p>}
              <button className="sa-btn-primary" onClick={handleAddDepartment}>
                <FaPlus /> Bölmə yarat
              </button>
            </div>

            <div className="sa-list">
              {departments.length === 0 ? (
                <p className="sa-bos">Hələ bölmə yoxdur</p>
              ) : (
                companies.map((c) => {
                  const companyDepartments = departments.filter(
                    (b) => b.companyId === c.id,
                  );
                  if (companyDepartments.length === 0) return null;
                  return (
                    <div key={c.id} className="sa-group">
                      <p className="sa-group-title">{c.name}</p>
                      {companyDepartments.map((b) => (
                        <div key={b.id} className="sa-list-item">
                          <div className="sa-list-item-info">
                            {editingDepartmentId === b.id ? (
                              <div className="sa-redakte-row">
                                <input
                                  type="text"
                                  value={editDepartmentName}
                                  onChange={(e) =>
                                    setEditDepartmentName(e.target.value)
                                  }
                                  className="sa-edit-input"
                                  autoFocus
                                />
                                <button
                                  className="sa-btn-primary sa-btn-sm"
                                  onClick={() => handleEditDepartment(b.id)}
                                >
                                  Saxla
                                </button>
                                <button
                                  className="sa-btn-cancel sa-btn-sm"
                                  onClick={() => {
                                    setEditingDepartmentId(null);
                                    setEditDepartmentName("");
                                  }}
                                >
                                  Ləğv et
                                </button>
                              </div>
                            ) : (
                              <>
                                <span className="sa-list-item-ad">{b.name}</span>
                                <span className="sa-list-item-meta">
                                  {
                                    users.filter((u) => u.departmentId === b.id)
                                      .length
                                  }{" "}
                                  istifadəçi
                                </span>
                              </>
                            )}
                          </div>
                          <div className="sa-item-actions">
                            <button
                              className="sa-btn-edit"
                              onClick={() => {
                                setEditingDepartmentId(b.id);
                                setEditDepartmentName(b.name);
                              }}
                              title="Redaktə et"
                            >
                              <FaPencilAlt />
                            </button>
                            <button
                              className="sa-btn-delete"
                              onClick={() => handleDeleteDepartment(b.id)}
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* İSTİFADƏÇİLƏR */}
        {activePage === "users" && (
          <div className="sa-page">
            <h2 className="sa-page-title">İstifadəçilər</h2>
            <div className="sa-card">
              <h3 className="sa-card-title">Yeni istifadəçi yarat</h3>
              <div className="sa-form-grid">
                <div className="sa-form-group">
                  <label>Ad Soyad *</label>
                  <input
                    type="text"
                    value={newUserFullName}
                    onChange={(e) => {
                      setNewUserFullName(e.target.value);
                      const { login, password } = generateCredentials(
                        e.target.value,
                      );
                      if (login) {
                        setNewUserLogin(login);
                        setNewUserPassword(password);
                      }
                    }}
                    placeholder="Ad Soyad"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Ata adı</label>
                  <input
                    type="text"
                    value={newUserFatherName}
                    onChange={(e) => setNewUserFatherName(e.target.value)}
                    placeholder="Ata adı"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Rütbə</label>
                  <RankSelect value={newUserRank} onChange={setNewUserRank} />
                </div>
                <div className="sa-form-group">
                  <label>Vəzifə</label>
                  <input
                    type="text"
                    value={newUserPosition}
                    onChange={(e) => setNewUserPosition(e.target.value)}
                    placeholder="Vəzifə"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Login *</label>
                  <input
                    type="text"
                    value={newUserLogin}
                    onChange={(e) => setNewUserLogin(e.target.value)}
                    placeholder="Login (avtomatik)"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Parol *</label>
                  <input
                    type="text"
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="Parol (avtomatik)"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Rol *</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                  >
                    <option value="Employee">İşçi</option>
                    <option value="DepartmentAdmin">Bölmə rəhbəri</option>
                    <option value="Admin">Müəssisə rəhbəri</option>
                  </select>
                </div>
                <div className="sa-form-group">
                  <label>Müəssisə *</label>
                  <select
                    value={newUserCompanyId}
                    onChange={(e) => {
                      setNewUserCompanyId(e.target.value);
                      setNewUserDepartmentId("");
                    }}
                  >
                    <option value="">Müəssisə seçin</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sa-form-group">
                  <label>Bölmə</label>
                  <select
                    value={newUserDepartmentId}
                    onChange={(e) => setNewUserDepartmentId(e.target.value)}
                    disabled={!newUserCompanyId}
                  >
                    <option value="">Bölmə seçin (istəyə görə)</option>
                    {departments
                      .filter((b) => b.companyId === newUserCompanyId)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              {error && activePage === "users" && (
                <p className="sa-xeta">{error}</p>
              )}
              {successMessage && <p className="sa-ugurlu">{successMessage}</p>}
              <button className="sa-btn-primary" onClick={handleAddUser}>
                <FaPlus /> İstifadəçi yarat
              </button>
            </div>

            <div className="sa-list">
              {users.filter((u) => u.role !== "SuperAdmin").length === 0 ? (
                <p className="sa-bos">Hələ istifadəçi yoxdur</p>
              ) : (
                companies.map((c) => {
                  const companyUsers = users.filter((u) => u.companyId === c.id);
                  if (companyUsers.length === 0) return null;
                  return (
                    <div key={c.id} className="sa-group">
                      <p className="sa-group-title">{c.name}</p>
                      {companyUsers.map((u) => (
                        <div key={u.login} className="sa-list-item">
                          <div className="sa-list-item-info">
                            <span className="sa-list-item-ad">
                              {u.fullName}
                              {u.rank && (
                                <span className="sa-rutbe-badge">
                                  {" "}
                                  • {u.rank}
                                </span>
                              )}
                            </span>
                            <span className="sa-list-item-meta">
                              {u.login} • {getRoleDisplayName(u.role)}
                              {u.departmentId &&
                                ` • ${departments.find((b) => b.id === u.departmentId)?.name || ""}`}
                              {u.fatherName && ` • Ata adı: ${u.fatherName}`}
                              {u.position && ` • ${u.position}`}
                            </span>
                            <span className="sa-list-item-parol">
                              🔑 Parol:{" "}
                              <span className="parol-text">
                                {visiblePasswords.includes(u.login)
                                  ? u.password
                                  : "••••••••"}
                              </span>
                              <button
                                className="sa-btn-icon"
                                onClick={() => togglePasswordVisibility(u.login)}
                                title={
                                  visiblePasswords.includes(u.login)
                                    ? "Gizlət"
                                    : "Göstər"
                                }
                              >
                                {visiblePasswords.includes(u.login) ? (
                                  <FaEyeSlash />
                                ) : (
                                  <FaEye />
                                )}
                              </button>
                              <button
                                className="sa-btn-icon"
                                onClick={() => {
                                  setPasswordEditingLogin(u.login);
                                  setNewPassword("");
                                  setConfirmNewPassword("");
                                  setEditingUserLogin(null);
                                }}
                                title="Parolu dəyişdir"
                              >
                                <FaKey />
                              </button>
                            </span>

                            {passwordEditingLogin === u.login && (
                              <div
                                style={{
                                  marginTop: 8,
                                  padding: "10px 12px",
                                  background: "var(--bg-primary)",
                                  border: "1px solid var(--border-primary)",
                                  borderRadius: 8,
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: 8,
                                }}
                              >
                                <div
                                  style={{
                                    display: "grid",
                                    gridTemplateColumns: "1fr 1fr",
                                    gap: 8,
                                  }}
                                >
                                  <div className="sa-form-group">
                                    <label>Yeni parol</label>
                                    <input
                                      type="password"
                                      placeholder="Yeni parol"
                                      value={newPassword}
                                      onChange={(e) =>
                                        setNewPassword(e.target.value)
                                      }
                                      autoFocus
                                      style={{
                                        padding: "6px 10px",
                                        fontSize: 12,
                                      }}
                                    />
                                  </div>
                                  <div className="sa-form-group">
                                    <label>Parolu təkrarla</label>
                                    <input
                                      type="password"
                                      placeholder="Parolu təkrarla"
                                      value={confirmNewPassword}
                                      onChange={(e) =>
                                        setConfirmNewPassword(e.target.value)
                                      }
                                      style={{
                                        padding: "6px 10px",
                                        fontSize: 12,
                                      }}
                                    />
                                  </div>
                                </div>
                                <div style={{ display: "flex", gap: 8 }}>
                                  <button
                                    className="sa-btn-primary sa-btn-sm"
                                    onClick={() => handleChangePassword(u.login)}
                                  >
                                    Təsdiqlə
                                  </button>
                                  <button
                                    className="sa-btn-cancel sa-btn-sm"
                                    onClick={() => {
                                      setPasswordEditingLogin(null);
                                      setNewPassword("");
                                      setConfirmNewPassword("");
                                      setError("");
                                    }}
                                  >
                                    Ləğv et
                                  </button>
                                </div>
                              </div>
                            )}

                            {editingUserLogin === u.login && (
                              <div
                                style={{
                                  marginTop: 8,
                                  padding: "10px 12px",
                                  background: "var(--bg-primary)",
                                  border: "1px solid var(--border-primary)",
                                  borderRadius: 8,
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: 8,
                                }}
                              >
                                <div
                                  style={{
                                    display: "grid",
                                    gridTemplateColumns: "1fr 1fr",
                                    gap: 8,
                                  }}
                                >
                                  <div className="sa-form-group">
                                    <label>Ad Soyad</label>
                                    <input
                                      type="text"
                                      placeholder="Ad Soyad"
                                      value={editFullName}
                                      onChange={(e) =>
                                        setEditFullName(e.target.value)
                                      }
                                      style={{
                                        padding: "6px 10px",
                                        fontSize: 12,
                                      }}
                                    />
                                  </div>
                                  <div className="sa-form-group">
                                    <label>Ata adı</label>
                                    <input
                                      type="text"
                                      placeholder="Ata adı"
                                      value={editFatherName}
                                      onChange={(e) =>
                                        setEditFatherName(e.target.value)
                                      }
                                      style={{
                                        padding: "6px 10px",
                                        fontSize: 12,
                                      }}
                                    />
                                  </div>
                                  <div className="sa-form-group">
                                    <label>Rütbə</label>
                                    <RankSelect
                                      value={editRank}
                                      onChange={setEditRank}
                                      style={{ padding: "6px 10px", fontSize: 12 }}
                                    />
                                  </div>
                                  <div className="sa-form-group">
                                    <label>Vəzifə</label>
                                    <input
                                      type="text"
                                      placeholder="Vəzifə"
                                      value={editPosition}
                                      onChange={(e) =>
                                        setEditPosition(e.target.value)
                                      }
                                      style={{
                                        padding: "6px 10px",
                                        fontSize: 12,
                                      }}
                                    />
                                  </div>
                                </div>
                                <div style={{ display: "flex", gap: 8 }}>
                                  <button
                                    className="sa-btn-primary sa-btn-sm"
                                    onClick={() => handleEditUser(u.login)}
                                  >
                                    Yadda saxla
                                  </button>
                                  <button
                                    className="sa-btn-cancel sa-btn-sm"
                                    onClick={() => setEditingUserLogin(null)}
                                  >
                                    Ləğv et
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="sa-item-actions">
                            <button
                              className="sa-btn-edit"
                              onClick={() => {
                                setEditingUserLogin(u.login);
                                setEditFullName(u.fullName);
                                setEditFatherName(u.fatherName || "");
                                setEditRank(u.rank || "");
                                setEditPosition(u.position || "");
                                setPasswordEditingLogin(null);
                              }}
                              title="Redaktə et"
                            >
                              <FaPencilAlt />
                            </button>
                            <button
                              className="sa-btn-delete"
                              onClick={() => handleDeleteUser(u.login)}
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {activePage === "performans" && (
          <div className="sa-page">
            <h2 className="sa-page-title">Performans</h2>
            <PerformancePanel users={users} currentUser={currentUser} />
          </div>
        )}

        {activePage === "elanlar" && (
          <div className="sa-page">
            <h2 className="sa-page-title">Elanlar</h2>
            <AnnouncementPanel users={users} currentUser={currentUser} />
          </div>
        )}

        {activePage === "aktivlik" && (
          <div className="sa-page">
            <h2 className="sa-page-title">Aktivlik Jurnalı</h2>
            <ActivityLog />
          </div>
        )}
      </div>
    </div>
  );
}

export default SuperAdminPanel;
