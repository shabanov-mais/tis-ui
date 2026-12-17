import { useState, useEffect } from "react";
import {
  FaPlus,
  FaTrash,
  FaSignOutAlt,
  FaLayerGroup,
  FaUsers,
  FaEye,
  FaEyeSlash,
  FaKey,
  FaTasks,
  FaChartBar,
  FaBullhorn,
  FaPencilAlt,
  FaStar,
} from "react-icons/fa";
import type { Company, Department, User } from "../../services/dataService";
import {
  institutionsAPI,
  departmentsAPI,
  usersAPI,
  favoritesAPI,
  authAPI,
  mapInstitutionDto,
  mapDepartmentDto,
  mapUserDto,
  getRoleDisplayName,
} from "../../services/api";
import "./InstitutionAdminPanel.css";
import StatsCards from "../shared/StatsCards";
import PerformancePanel from "../shared/PerformancePanel";
import AnnouncementPanel from "../shared/AnnouncementPanel";
import { addLog } from "../shared/logHelper";
import RankSelect from "../shared/RankSelect";
import { appAlert, appConfirm } from "../../services/dialogService";

interface Props {
  currentUser: User;
  onLogout: () => void;
  onGoToDashboard: () => void;
  embedded?: boolean;
  activePage?: "bolmeler" | "users" | "performans" | "elanlar";
  onActivePageChange?: (page: "bolmeler" | "users" | "performans" | "elanlar") => void;
}

const generateCredentials = (fullName: string) => {
  const parts = fullName.trim().split(" ");
  if (parts.length < 2) return { login: "", password: "" };
  const firstName = parts[0];
  const lastName = parts[1];
  const login = (firstName.charAt(0) + "." + lastName)
    .toLowerCase()
    .replace(/ə/g, "e").replace(/ş/g, "s").replace(/ç/g, "c")
    .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o")
    .replace(/ı/g, "i").replace(/İ/g, "i").replace(/Ə/g, "e")
    .replace(/Ş/g, "s").replace(/Ç/g, "c").replace(/Ğ/g, "g")
    .replace(/Ü/g, "u").replace(/Ö/g, "o");
  const password = lastName.charAt(0).toUpperCase() + lastName.slice(1).toLowerCase() + "123";
  return { login, password };
};

function InstitutionAdminPanel({ currentUser, onLogout, onGoToDashboard, embedded = false, activePage: controlledPage, onActivePageChange }: Props) {
  type PageType = "bolmeler" | "users" | "performans" | "elanlar";
  const [uncontrolledPage, setUncontrolledPage] = useState<PageType>("bolmeler");
  const activePage = controlledPage ?? uncontrolledPage;
  const setActivePage = (page: PageType) => {
    setUncontrolledPage(page);
    onActivePageChange?.(page);
  };
  const [company, setCompany] = useState<Company | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [userSearch, setUserSearch] = useState("");

  const [newDepartmentName, setNewDepartmentName] = useState("");
  const [newDepartmentAdminLogin, setNewDepartmentAdminLogin] = useState("");
  const [newDepartmentAdminPassword, setNewDepartmentAdminPassword] = useState("");
  const [newDepartmentAdminFullName, setNewDepartmentAdminFullName] = useState("");

  const [newUserLogin, setNewUserLogin] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserFullName, setNewUserFullName] = useState("");
  const [newUserFatherName, setNewUserFatherName] = useState("");
  const [newUserRank, setNewUserRank] = useState("");
  const [newUserPosition, setNewUserPosition] = useState("");
  const [newUserRole, setNewUserRole] = useState("Employee");
  const [newUserDepartmentId, setNewUserDepartmentId] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [visiblePasswords, setVisiblePasswords] = useState<string[]>([]);
  const [passwordEditingLogin, setPasswordEditingLogin] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [editingUserLogin, setEditingUserLogin] = useState<string | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editRank, setEditRank] = useState("");
  const [editPosition, setEditPosition] = useState("");
  const [editFatherName, setEditFatherName] = useState("");

  const [editingDepartmentId, setEditingDepartmentId] = useState<string | null>(null);
  const [editDepartmentName, setEditDepartmentName] = useState("");

  const [isEditingInstitution, setIsEditingInstitution] = useState(false);
  const [newInstitutionName, setNewInstitutionName] = useState("");
  const [newInstitutionLogo, setNewInstitutionLogo] = useState("");

  const loadData = async () => {
    const companyId = currentUser.companyId;

    try {
      const bData = await departmentsAPI.getAll(companyId);
      setDepartments((bData || []).map(mapDepartmentDto) as Department[]);
    } catch {
      setDepartments([]);
    }

    try {
      const uData = await usersAPI.getAll();
      setUsers((uData || []).map(mapUserDto) as User[]);
    } catch {
      setUsers([]);
    }

    try {
      const fData = await favoritesAPI.getMine();
      setFavoriteIds((fData || []).map(String));
    } catch {
      setFavoriteIds([]);
    }

    if (companyId) {
      try {
        const cData = await institutionsAPI.getById(companyId);
        if (cData) setCompany(mapInstitutionDto(cData) as Company);
      } catch {
        setCompany({ id: companyId, name: currentUser.fullName, adminLogin: currentUser.login, createdAt: "" });
      }
    }
  };

  useEffect(() => { loadData(); }, [currentUser.login]);

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setError("");
    setTimeout(() => setSuccessMessage(""), 3000);
  };

  const handleAddDepartment = async () => {
    if (!company) return;
    if (!newDepartmentName.trim() || !newDepartmentAdminLogin.trim() || !newDepartmentAdminPassword.trim() || !newDepartmentAdminFullName.trim()) {
      setError("Bütün sahələri doldurun"); return;
    }
    try {
      await departmentsAPI.create({
        name: newDepartmentName.trim(), institutionId: company.id,
        adminFullName: newDepartmentAdminFullName.trim(),
        adminUsername: newDepartmentAdminLogin.trim(),
        adminPassword: newDepartmentAdminPassword.trim(),
      });
      setNewDepartmentName(""); setNewDepartmentAdminLogin(""); setNewDepartmentAdminPassword(""); setNewDepartmentAdminFullName(""); setError("");
      addLog("department_created", currentUser.fullName, currentUser.login, `"${newDepartmentName}" bölməsini yaratdı`);
      showSuccess("Bölmə uğurla yaradıldı");
      await loadData();
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  const handleDeleteDepartment = async (departmentId: string) => {
    const targetDepartment = departments.find((b) => b.id === departmentId);
    try {
      await departmentsAPI.delete(departmentId);
      addLog("department_deleted", currentUser.fullName, currentUser.login, `"${targetDepartment?.name || departmentId}" bölməsini sildi`);
      showSuccess("Bölmə silindi");
      await loadData();
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  const handleEditDepartment = async (departmentId: string) => {
    if (!editDepartmentName.trim()) return;
    try {
      await departmentsAPI.update(departmentId, { name: editDepartmentName.trim() });
      setEditingDepartmentId(null); setEditDepartmentName("");
      showSuccess("Bölmə adı dəyişdirildi");
      await loadData();
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  const handleUpdateInstitution = async () => {
    if (!company) return;
    try {
      const dto: any = {};
      if (newInstitutionName.trim()) dto.name = newInstitutionName.trim();
      if (newInstitutionLogo) dto.logo = newInstitutionLogo;
      if (Object.keys(dto).length === 0) { setError("Ən azı birini dəyişin"); return; }
      await institutionsAPI.update(company.id, dto);
      setIsEditingInstitution(false); setNewInstitutionName(""); setNewInstitutionLogo("");
      showSuccess("Müəssisə məlumatları yeniləndi");
      await loadData();
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  const handleAddUser = async () => {
    if (!newUserLogin.trim() || !newUserPassword.trim() || !newUserFullName.trim() || !newUserDepartmentId) {
      setError("Bütün məcburi sahələri doldurun"); return;
    }
    if (users.find((u: any) => u.login === newUserLogin.trim())) {
      setError("Bu login artıq istifadə olunub"); return;
    }
    try {
      await authAPI.register({
        fullName: newUserFullName.trim(), username: newUserLogin.trim(),
        password: newUserPassword.trim(), role: newUserRole,
        fatherName: newUserFatherName.trim(), rank: newUserRank,
        position: newUserPosition.trim(),
        institutionId: company?.id, departmentId: newUserDepartmentId,
      });
      setNewUserLogin(""); setNewUserPassword(""); setNewUserFullName(""); setNewUserFatherName(""); setNewUserRank(""); setNewUserPosition(""); setNewUserRole("Employee"); setNewUserDepartmentId(""); setError("");
      addLog("user_created", currentUser.fullName, currentUser.login, `"${newUserFullName}" istifadəçisini yaratdı`);
      showSuccess("İstifadəçi uğurla yaradıldı");
      await loadData();
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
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
      addLog("user_deleted", currentUser.fullName, currentUser.login, `"${targetUser.fullName}" istifadəçisini sildi`);
      showSuccess("İstifadəçi silindi");
      await loadData();
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  const handleEditUser = async (login: string) => {
    const user = users.find(u => u.login === login);
    if (!user?.id) return;
    try {
      await usersAPI.update(user.id, {
        fullName: editFullName.trim() || user.fullName, role: user.role,
        fatherName: editFatherName.trim() || user.fatherName || "",
        rank: editRank.trim() || user.rank || "",
        position: editPosition.trim() || user.position || "",
      });
      setEditingUserLogin(null);
      showSuccess("İstifadəçi yeniləndi");
      await loadData();
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  const togglePasswordVisibility = (login: string) => {
    setVisiblePasswords((prev) =>
      prev.includes(login) ? prev.filter((l) => l !== login) : [...prev, login]
    );
  };

  const handleChangePassword = async (login: string) => {
    if (!newPassword.trim()) { setError("Yeni parolu daxil edin"); return; }
    if (newPassword !== confirmNewPassword) { setError("Parollar uyğun gəlmir"); return; }
    const user = users.find((u) => u.login === login);
    if (!user?.id) { setError("İstifadəçi tapılmadı"); return; }
    try {
      await usersAPI.update(user.id, { fullName: user.fullName, role: user.role, newPassword: newPassword.trim() });
      setPasswordEditingLogin(null); setNewPassword(""); setConfirmNewPassword(""); setError("");
      showSuccess("Parol uğurla dəyişdirildi");
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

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

  // Müəssisə rəhbəri default olaraq yalnız bölmə rəhbərlərini görür.
  // Axtarışda öz müəssisəsinin bütün işçiləri tapılır; favoritlər siyahıda qalır.
  const institutionUsers = users.filter(
    (u) => u.login !== currentUser.login &&
      (!currentUser.companyId || u.companyId === currentUser.companyId),
  );
  const searchQuery = userSearch.trim().toLocaleLowerCase("az-AZ");
  const favoriteUsers = institutionUsers.filter(
    (u) => u.id && favoriteIds.includes(u.id) && u.role !== "DepartmentAdmin",
  );
  const visibleGroups: { title: string; items: User[] }[] = searchQuery
    ? [{
        title: "Axtarış nəticəsi",
        items: institutionUsers.filter(
          (u) =>
            u.fullName.toLocaleLowerCase("az-AZ").includes(searchQuery) ||
            u.login.toLocaleLowerCase("az-AZ").includes(searchQuery),
        ),
      }]
    : [
        ...(favoriteUsers.length > 0 ? [{ title: "★ Favoritlər", items: favoriteUsers }] : []),
        ...departments.flatMap((b) => {
          const heads = institutionUsers.filter(
            (u) => u.departmentId === b.id && u.role === "DepartmentAdmin",
          );
          return heads.length > 0 ? [{ title: b.name, items: heads }] : [];
        }),
      ];

  if (!company) {
    return (
      <div className={`map-container${embedded ? " embedded" : ""}`}>
        <p className="map-yuklenme">Müəssisə məlumatları yüklənir...</p>
      </div>
    );
  }

  return (
    <div className={`map-container${embedded ? " embedded" : ""}`}>
      <div className="map-sidebar">
        {(company as any).logo
          ? <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '8px 0' }}>
              <img src={(company as any).logo} alt="logo" style={{ maxHeight: 56, maxWidth: 130, objectFit: 'contain' }} />
            </div>
          : <div className="map-logo">TİS</div>
        }
        <div className="map-company-name">{company.name}</div>
        <div className="map-logo-sub">Müəssisə rəhbəri</div>
        <nav className="map-nav">
          <button className={`map-nav-btn ${activePage === "bolmeler" ? "aktiv" : ""}`} onClick={() => setActivePage("bolmeler")}><FaLayerGroup /> Bölmələr</button>
          <button className={`map-nav-btn ${activePage === "users" ? "aktiv" : ""}`} onClick={() => setActivePage("users")}><FaUsers /> İstifadəçilər</button>
          <button className={`map-nav-btn ${activePage === "performans" ? "aktiv" : ""}`} onClick={() => setActivePage("performans")}><FaChartBar /> Performans</button>
          <button className={`map-nav-btn ${activePage === "elanlar" ? "aktiv" : ""}`} onClick={() => setActivePage("elanlar")}><FaBullhorn /> Elanlar</button>
          <button className="map-nav-btn map-dashboard-btn" onClick={onGoToDashboard}><FaTasks /> Tapşırıq pəncərəsi</button>
        </nav>
        <button className="map-logout" onClick={onLogout}><FaSignOutAlt /> Çıxış</button>
      </div>

      <div className="map-content">
        {activePage === "bolmeler" && (
          <div className="map-page">
            <div className="map-muessise-header">
              {isEditingInstitution ? (
                <div className="map-redakte-form">
                  <div className="map-redakte-row">
                    <input type="text" value={newInstitutionName} onChange={(e) => setNewInstitutionName(e.target.value)} placeholder={company.name} className="map-inline-input map-inline-input-full" />
                  </div>
                  <div className="map-redakte-row">
                    {newInstitutionLogo && <img src={newInstitutionLogo} alt="logo" className="map-redakte-logo-preview" />}
                    <label className="map-btn-icon map-logo-label" title="Logo seç">
                      <FaPencilAlt />
                      <input type="file" accept="image/*" className="map-hidden-input"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 2 * 1024 * 1024) { void appAlert("2MB-dan böyükdür"); return; }
                          const base64 = await new Promise<string>((resolve) => {
                            const reader = new FileReader();
                            reader.onload = () => resolve(reader.result as string);
                            reader.readAsDataURL(file);
                          });
                          setNewInstitutionLogo(base64);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {newInstitutionLogo && <button className="map-btn-icon map-logo-sil-btn" onClick={() => setNewInstitutionLogo("")} title="Logoyu sil"><FaTrash /></button>}
                    <span className="map-redakte-hint">Logo dəyiş (istəyə görə)</span>
                  </div>
                  {error && <p className="map-xeta map-xeta-no-margin">{error}</p>}
                  <div className="map-redakte-row">
                    <button className="map-btn-primary map-btn-sm" onClick={handleUpdateInstitution}>Saxla</button>
                    <button className="map-btn-cancel map-btn-sm" onClick={() => { setIsEditingInstitution(false); setNewInstitutionName(""); setNewInstitutionLogo(""); setError(""); }}>Ləğv et</button>
                  </div>
                </div>
              ) : (
                <div className="map-redakte-row">
                  {(company as any).logo && <img src={(company as any).logo} alt="logo" className="map-company-logo" />}
                  <h2 className="map-page-title map-page-title-no-margin">Bölmələr — {company.name}</h2>
                  <button className="map-btn-icon" onClick={() => { setIsEditingInstitution(true); setNewInstitutionName(company.name); }} title="Müəssisəni redaktə et"><FaPencilAlt /></button>
                </div>
              )}
            </div>

            <StatsCards currentUser={currentUser} allowedLogins={users.map((u) => u.login)} />

            <div className="map-card">
              <h3 className="map-card-title">Yeni bölmə yarat</h3>
              <div className="map-form-grid">
                <div className="map-form-group"><label>Bölmə adı *</label><input type="text" value={newDepartmentName} onChange={(e) => setNewDepartmentName(e.target.value)} placeholder="Bölmənin adı" /></div>
                <div className="map-form-group"><label>Bölmə rəhbəri adı soyadı *</label><input type="text" value={newDepartmentAdminFullName} onChange={(e) => setNewDepartmentAdminFullName(e.target.value)} placeholder="Ad Soyad" /></div>
                <div className="map-form-group"><label>Bölmə rəhbəri login *</label><input type="text" value={newDepartmentAdminLogin} onChange={(e) => setNewDepartmentAdminLogin(e.target.value)} placeholder="Login" /></div>
                <div className="map-form-group"><label>Bölmə rəhbəri parol *</label><input type="password" value={newDepartmentAdminPassword} onChange={(e) => setNewDepartmentAdminPassword(e.target.value)} placeholder="Parol" /></div>
              </div>
              {error && <p className="map-xeta">{error}</p>}
              {successMessage && <p className="map-ugurlu">{successMessage}</p>}
              <button className="map-btn-primary" onClick={handleAddDepartment}><FaPlus /> Bölmə yarat</button>
            </div>

            <div className="map-list">
              {departments.length === 0 ? <p className="map-bos">Hələ bölmə yoxdur</p> : (
                departments.map((b) => (
                  <div key={b.id} className="map-list-item">
                    <div className="map-list-item-info">
                      {editingDepartmentId === b.id ? (
                        <div className="map-redakte-row">
                          <input type="text" value={editDepartmentName} onChange={(e) => setEditDepartmentName(e.target.value)} className="map-inline-input" autoFocus />
                          <button className="map-btn-primary map-btn-sm" onClick={() => handleEditDepartment(b.id)}>Saxla</button>
                          <button className="map-btn-cancel map-btn-sm" onClick={() => { setEditingDepartmentId(null); setEditDepartmentName(""); }}>Ləğv et</button>
                        </div>
                      ) : (
                        <>
                          <span className="map-list-item-ad">{b.name}</span>
                          <span className="map-list-item-meta">Rəhbər: {b.adminLogin} • {users.filter((u) => u.departmentId === b.id).length} işçi</span>
                        </>
                      )}
                    </div>
                    <div className="map-item-actions">
                      <button className="map-btn-icon" onClick={() => { setEditingDepartmentId(b.id); setEditDepartmentName(b.name); }} title="Redaktə et"><FaPencilAlt /></button>
                      <button className="map-btn-delete" onClick={() => handleDeleteDepartment(b.id)}><FaTrash /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activePage === "users" && (
          <div className="map-page">
            <h2 className="map-page-title">İstifadəçilər</h2>
            <div className="map-card">
              <h3 className="map-card-title">Yeni istifadəçi yarat</h3>
              <div className="map-form-grid">
                <div className="map-form-group"><label>Ad Soyad *</label><input type="text" value={newUserFullName} onChange={(e) => { setNewUserFullName(e.target.value); const { login, password } = generateCredentials(e.target.value); if (login) { setNewUserLogin(login); setNewUserPassword(password); } }} placeholder="Ad Soyad" /></div>
                <div className="map-form-group"><label>Ata adı</label><input type="text" value={newUserFatherName} onChange={(e) => setNewUserFatherName(e.target.value)} placeholder="Ata adı" /></div>
                <div className="map-form-group"><label>Rütbə</label><RankSelect value={newUserRank} onChange={setNewUserRank} /></div>
                <div className="map-form-group"><label>Vəzifə</label><input type="text" value={newUserPosition} onChange={(e) => setNewUserPosition(e.target.value)} placeholder="Vəzifə" /></div>
                <div className="map-form-group"><label>Login *</label><input type="text" value={newUserLogin} onChange={(e) => setNewUserLogin(e.target.value)} placeholder="Login (avtomatik)" /></div>
                <div className="map-form-group"><label>Parol *</label><input type="text" value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)} placeholder="Parol (avtomatik)" /></div>
                <div className="map-form-group"><label>Rol *</label><select value={newUserRole} onChange={(e) => setNewUserRole(e.target.value)}><option value="Employee">İşçi</option><option value="DepartmentAdmin">Bölmə rəhbəri</option></select></div>
                <div className="map-form-group"><label>Bölmə *</label><select value={newUserDepartmentId} onChange={(e) => setNewUserDepartmentId(e.target.value)}><option value="">Bölmə seçin</option>{departments.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
              </div>
              {error && <p className="map-xeta">{error}</p>}
              {successMessage && <p className="map-ugurlu">{successMessage}</p>}
              <button className="map-btn-primary" onClick={handleAddUser}><FaPlus /> İstifadəçi yarat</button>
            </div>

            <div className="map-form-group" style={{ marginBottom: 12 }}>
              <input type="text" placeholder="Ad Soyad axtar..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} />
            </div>

            <div className="map-list">
              {visibleGroups.length === 0 ? <p className="map-bos">Hələ istifadəçi yoxdur</p> : (
                visibleGroups.map((g) => (
                    <div key={g.title} className="map-group">
                      <p className="map-group-title">{g.title}</p>
                      {g.items.map((u) => (
                        <div key={u.login} className="map-list-item">
                          <div className="map-list-item-info">
                            <span className="map-list-item-ad">
                              {u.fullName}
                              {u.rank && <span className="map-rutbe-badge">• {u.rank}</span>}
                            </span>
                            <span className="map-list-item-meta">{u.login} • {getRoleDisplayName(u.role)}{u.fatherName && ` • Ata adı: ${u.fatherName}`}{u.position && ` • ${u.position}`}</span>
                            <span className="map-list-item-parol">
                              🔑 Parol: <span className="parol-text">{visiblePasswords.includes(u.login) ? u.password : "••••••••"}</span>
                              <button className="map-btn-icon" onClick={() => togglePasswordVisibility(u.login)} title={visiblePasswords.includes(u.login) ? "Gizlət" : "Göstər"}>{visiblePasswords.includes(u.login) ? <FaEyeSlash /> : <FaEye />}</button>
                              <button className="map-btn-icon" onClick={() => { setPasswordEditingLogin(u.login); setNewPassword(""); setConfirmNewPassword(""); setEditingUserLogin(null); }} title="Parolu dəyişdir"><FaKey /></button>
                            </span>

                            {passwordEditingLogin === u.login && (
                              <div style={{ marginTop: 8, padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-primary)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                  <div className="map-form-group">
                                    <label>Yeni parol</label>
                                    <input type="password" placeholder="Yeni parol" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoFocus style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                  <div className="map-form-group">
                                    <label>Parolu təkrarla</label>
                                    <input type="password" placeholder="Parolu təkrarla" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: 8 }}>
                                  <button className="map-btn-primary map-btn-sm" onClick={() => handleChangePassword(u.login)}>Təsdiqlə</button>
                                  <button className="map-btn-cancel map-btn-sm" onClick={() => { setPasswordEditingLogin(null); setNewPassword(""); setConfirmNewPassword(""); setError(""); }}>Ləğv et</button>
                                </div>
                              </div>
                            )}

                            {editingUserLogin === u.login && (
                              <div style={{ marginTop: 8, padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-primary)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                  <div className="map-form-group">
                                    <label>Ad Soyad</label>
                                    <input type="text" placeholder="Ad Soyad" value={editFullName} onChange={(e) => setEditFullName(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                  <div className="map-form-group">
                                    <label>Ata adı</label>
                                    <input type="text" placeholder="Ata adı" value={editFatherName} onChange={(e) => setEditFatherName(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                  <div className="map-form-group">
                                    <label>Rütbə</label>
                                    <RankSelect value={editRank} onChange={setEditRank} style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                  <div className="map-form-group">
                                    <label>Vəzifə</label>
                                    <input type="text" placeholder="Vəzifə" value={editPosition} onChange={(e) => setEditPosition(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: 8 }}>
                                  <button className="map-btn-primary map-btn-sm" onClick={() => handleEditUser(u.login)}>Yadda saxla</button>
                                  <button className="map-btn-cancel map-btn-sm" onClick={() => setEditingUserLogin(null)}>Ləğv et</button>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="map-item-actions">
                            {u.role !== "DepartmentAdmin" && (
                              <button className={`map-btn-icon${u.id && favoriteIds.includes(u.id) ? " favorited" : ""}`} onClick={() => toggleFavorite(u)} title={u.id && favoriteIds.includes(u.id) ? "Favoritlərdən çıxar" : "Favoritlərə əlavə et"}><FaStar /></button>
                            )}
                            <button className="map-btn-icon" onClick={() => { setEditingUserLogin(u.login); setEditFullName(u.fullName); setEditFatherName(u.fatherName || ""); setEditRank(u.rank || ""); setEditPosition(u.position || ""); setPasswordEditingLogin(null); }} title="Redaktə et"><FaPencilAlt /></button>
                            <button className="map-btn-delete" onClick={() => handleDeleteUser(u.login)}><FaTrash /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                ))
              )}
            </div>
          </div>
        )}

        {activePage === "performans" && (
          <div className="map-page">
            <h2 className="map-page-title">Performans</h2>
            <PerformancePanel users={users} currentUser={currentUser} />
          </div>
        )}

        {activePage === "elanlar" && (
          <div className="map-page">
            <h2 className="map-page-title">Elanlar</h2>
            <AnnouncementPanel users={users} currentUser={currentUser} />
          </div>
        )}
      </div>
    </div>
  );
}

export default InstitutionAdminPanel;
