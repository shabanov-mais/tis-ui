import { useState, useEffect } from "react";
import {
  FaPlus,
  FaTrash,
  FaSignOutAlt,
  FaUsers,
  FaEye,
  FaEyeSlash,
  FaKey,
  FaTasks,
  FaChartBar,
  FaBullhorn,
  FaPencilAlt,
} from "react-icons/fa";
import type { Department, User } from "../../services/dataService";
import {
  departmentsAPI, usersAPI, authAPI,
  institutionsAPI, mapInstitutionDto,
  mapDepartmentDto, mapUserDto, getRoleDisplayName,
} from "../../services/api";
import "./DepartmentAdminPanel.css";
import StatsCards from "../shared/StatsCards";
import PerformancePanel from "../shared/PerformancePanel";
import AnnouncementPanel from "../shared/AnnouncementPanel";
import { addLog } from "../shared/logHelper";
import { appConfirm } from "../../services/dialogService";
import RankSelect from "../shared/RankSelect";

interface Props {
  currentUser: User;
  onLogout: () => void;
  onGoToDashboard: () => void;
  embedded?: boolean;
  activePage?: "users" | "performans" | "elanlar";
  onActivePageChange?: (page: "users" | "performans" | "elanlar") => void;
}

const generateCredentials = (fullName: string) => {
  const parts = fullName.trim().split(' ');
  if (parts.length < 2) return { login: '', password: '' };
  const firstName = parts[0];
  const lastName = parts[1];
  const login = (firstName.charAt(0) + '.' + lastName)
    .toLowerCase()
    .replace(/ə/g, 'e').replace(/ş/g, 's').replace(/ç/g, 'c')
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o')
    .replace(/ı/g, 'i').replace(/İ/g, 'i').replace(/Ə/g, 'e')
    .replace(/Ş/g, 's').replace(/Ç/g, 'c').replace(/Ğ/g, 'g')
    .replace(/Ü/g, 'u').replace(/Ö/g, 'o');
  const password = lastName.charAt(0).toUpperCase() + lastName.slice(1).toLowerCase() + '123';
  return { login, password };
};

function DepartmentAdminPanel({ currentUser, onLogout, onGoToDashboard, embedded = false, activePage: controlledPage, onActivePageChange }: Props) {
  type PageType = "users" | "performans" | "elanlar";
  const [uncontrolledPage, setUncontrolledPage] = useState<PageType>("users");
  const activePage = controlledPage ?? uncontrolledPage;
  const setActivePage = (page: PageType) => {
    setUncontrolledPage(page);
    onActivePageChange?.(page);
  };
  const [department, setDepartment] = useState<Department | null>(null);
  const [companyLogo, setCompanyLogo] = useState<string | undefined>(undefined);
  const [users, setUsers] = useState<User[]>([]);

  // İstifadəçi formu
  const [newUserLogin, setNewUserLogin] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserFullName, setNewUserFullName] = useState("");
  const [newUserFatherName, setNewUserFatherName] = useState("");
  const [newUserRank, setNewUserRank] = useState("");
  const [newUserPosition, setNewUserPosition] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Parol göstərmə/gizlətmə
  const [visiblePasswords, setVisiblePasswords] = useState<string[]>([]);

  // Parol dəyişdirmə
  const [passwordEditingLogin, setPasswordEditingLogin] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // Redaktə
  const [editingUserLogin, setEditingUserLogin] = useState<string | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editRank, setEditRank] = useState("");
  const [editPosition, setEditPosition] = useState("");
  const [editFatherName, setEditFatherName] = useState("");

  // Bölmə adı dəyişdirmə
  const [isEditingDepartmentName, setIsEditingDepartmentName] = useState(false);
  const [newDepartmentName, setNewDepartmentName] = useState("");

  const loadData = async () => {
    const departmentId = currentUser.departmentId;
    const companyId = currentUser.companyId;

    try {
      const uData = await usersAPI.getAll();
      const allUsers = (uData || []).map(mapUserDto) as User[];
      setUsers(departmentId ? allUsers.filter(u => u.departmentId === departmentId) : allUsers);
    } catch { /* ignore */ }

    if (departmentId) {
      try {
        const bData = await departmentsAPI.getAll(companyId);
        const found = (bData || []).map(mapDepartmentDto).find((b: any) => b.id === departmentId);
        if (found) setDepartment(found as Department);
        else setDepartment({ id: departmentId, name: currentUser.fullName + ' bölməsi', companyId: companyId || '', adminLogin: currentUser.login });
      } catch { setDepartment({ id: departmentId, name: 'Bölmə', companyId: companyId || '', adminLogin: currentUser.login }); }
    }

    if (companyId) {
      try {
        const mData = await institutionsAPI.getAll();
        const found = (mData || []).map(mapInstitutionDto).find((m: any) => m.id === companyId);
        if (found?.logo) setCompanyLogo(found.logo);
      } catch { /* ignore */ }
    }
  };

  useEffect(() => { loadData(); }, [currentUser.login]);

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setError("");
    setTimeout(() => setSuccessMessage(""), 3000);
  };

  // İSTİFADƏÇİ YARAT
  const handleAddUser = async () => {
    if (!department) return;
    if (!newUserLogin.trim() || !newUserPassword.trim() || !newUserFullName.trim()) {
      setError("Bütün məcburi sahələri doldurun"); return;
    }
    if (users.find((u: any) => u.login === newUserLogin.trim())) {
      setError("Bu login artıq istifadə olunub"); return;
    }
    try {
      await authAPI.register({
        fullName: newUserFullName.trim(),
        username: newUserLogin.trim(),
        password: newUserPassword.trim(),
        role: "Employee",
        fatherName: newUserFatherName.trim(),
        rank: newUserRank,
        position: newUserPosition.trim(),
        institutionId: department.companyId || null,
        departmentId: department.id,
      });
      setNewUserLogin(""); setNewUserPassword(""); setNewUserFullName(""); setNewUserFatherName(""); setNewUserRank(""); setNewUserPosition(""); setError("");
      addLog('user_created', currentUser.fullName, currentUser.login, `"${newUserFullName}" istifadəçisini yaratdı`);
      showSuccess("İstifadəçi uğurla yaradıldı");
      await loadData();
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  // İSTİFADƏÇİ SİL
  const handleDeleteUser = async (login: string) => {
    const targetUser = users.find(u => u.login === login);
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
      addLog('user_deleted', currentUser.fullName, currentUser.login, `"${targetUser.fullName}" istifadəçisini sildi`);
      showSuccess("İstifadəçi silindi");
      await loadData();
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  // PAROL GÖSTƏR/GİZLƏT
  const togglePasswordVisibility = (login: string) => {
    setVisiblePasswords((prev) =>
      prev.includes(login) ? prev.filter((l) => l !== login) : [...prev, login]
    );
  };

  // PAROLU DƏYİŞDİR
  const handleChangePassword = async (login: string) => {
    if (!newPassword.trim()) { setError("Yeni parolu daxil edin"); return; }
    if (newPassword !== confirmNewPassword) { setError("Parollar uyğun gəlmir"); return; }
    const user = users.find(u => u.login === login);
    if (!user?.id) { setError("İstifadəçi tapılmadı"); return; }
    try {
      await usersAPI.update(user.id, { fullName: user.fullName, role: user.role, newPassword: newPassword.trim() });
      setPasswordEditingLogin(null); setNewPassword(""); setConfirmNewPassword(""); setError("");
      showSuccess("Parol uğurla dəyişdirildi");
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  // BÖLMƏ ADINI DƏYİŞDİR
  const handleUpdateDepartmentName = async () => {
    if (!newDepartmentName.trim() || !department) return;
    try {
      await departmentsAPI.update(department.id, { name: newDepartmentName.trim() });
      showSuccess("Bölmə adı dəyişdirildi");
      setIsEditingDepartmentName(false);
      setNewDepartmentName("");
      await loadData();
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  // İŞÇİ REDAKTƏ ET
  const handleEditUser = async (login: string) => {
    const user = users.find(u => u.login === login);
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
    } catch (err: any) { setError(err.message || "Xəta baş verdi"); }
  };

  if (!department) {
    return (
      <div className={`bap-container${embedded ? " embedded" : ""}`}>
        <p style={{ color: "#ff6b6b", padding: 20 }}>Bölmə məlumatları yüklənir...</p>
      </div>
    );
  }

  return (
    <div className={`bap-container${embedded ? " embedded" : ""}`}>
      {/* SIDEBAR */}
      <div className="bap-sidebar">
        {companyLogo
          ? <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '8px 0' }}>
              <img src={companyLogo} alt="logo" style={{ maxHeight: 56, maxWidth: 130, objectFit: 'contain' }} />
            </div>
          : <div className="bap-logo">TİS</div>
        }
        <div className="bap-bolme-name">{department.name}</div>
        <div className="bap-logo-sub">Bölmə rəhbəri</div>

        <div className="bap-nav">
          <div className={`bap-nav-btn ${activePage === "users" ? "aktiv" : ""}`} onClick={() => setActivePage("users")}>
            <FaUsers /> İşçilər
          </div>
          <div className={`bap-nav-btn ${activePage === "performans" ? "aktiv" : ""}`} onClick={() => setActivePage("performans")}>
            <FaChartBar /> Performans
          </div>
          <div className={`bap-nav-btn ${activePage === "elanlar" ? "aktiv" : ""}`} onClick={() => setActivePage("elanlar")}>
            <FaBullhorn /> Elanlar
          </div>
        </div>

        <button className="bap-nav-btn bap-dashboard-btn" onClick={onGoToDashboard}>
          <FaTasks /> Tapşırıq pəncərəsi
        </button>

        <button className="bap-logout" onClick={onLogout}>
          <FaSignOutAlt /> Çıxış
        </button>
      </div>

      {/* MƏZMUN */}
      <div className="bap-content">
        {/* İŞÇİLƏR */}
        {activePage === "users" && (
          <div className="bap-page">

            {/* BÖLMƏ ADI */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              {isEditingDepartmentName ? (
                <>
                  <input
                    type="text"
                    value={newDepartmentName}
                    onChange={(e) => setNewDepartmentName(e.target.value)}
                    placeholder="Yeni bölmə adı"
                    className="bap-inline-input"
                  />
                  <button className="bap-btn-primary bap-btn-sm" onClick={handleUpdateDepartmentName}>Saxla</button>
                  <button className="bap-btn-cancel bap-btn-sm" onClick={() => { setIsEditingDepartmentName(false); setNewDepartmentName(""); }}>Ləğv et</button>
                </>
              ) : (
                <>
                  <h2 className="bap-page-title" style={{ margin: 0 }}>İşçilər - {department.name}</h2>
                  <button className="bap-btn-icon" onClick={() => { setIsEditingDepartmentName(true); setNewDepartmentName(department.name); }} title="Bölmə adını dəyiş">
                    <FaPencilAlt />
                  </button>
                </>
              )}
            </div>

            <StatsCards
              currentUser={currentUser}
              allowedLogins={[...users.map(u => u.login), currentUser.login]}
            />

            <div className="bap-card">
              <h3 className="bap-card-title">Yeni işçi əlavə et</h3>
              <div className="bap-form-grid">
                <div className="bap-form-group">
                  <label>Ad Soyad *</label>
                  <input
                    type="text"
                    value={newUserFullName}
                    onChange={(e) => {
                      setNewUserFullName(e.target.value);
                      const { login, password } = generateCredentials(e.target.value);
                      if (login) { setNewUserLogin(login); setNewUserPassword(password); }
                    }}
                    placeholder="Ad Soyad"
                  />
                </div>
                <div className="bap-form-group">
                  <label>Ata adı</label>
                  <input type="text" value={newUserFatherName} onChange={(e) => setNewUserFatherName(e.target.value)} placeholder="Ata adı" />
                </div>
                <div className="bap-form-group">
                  <label>Rütbə</label>
                  <RankSelect value={newUserRank} onChange={setNewUserRank} />
                </div>
                <div className="bap-form-group">
                  <label>Vəzifə</label>
                  <input type="text" value={newUserPosition} onChange={(e) => setNewUserPosition(e.target.value)} placeholder="Vəzifə" />
                </div>
                <div className="bap-form-group">
                  <label>Login *</label>
                  <input type="text" value={newUserLogin} onChange={(e) => setNewUserLogin(e.target.value)} placeholder="Login (avtomatik)" />
                </div>
                <div className="bap-form-group">
                  <label>Parol *</label>
                  <input type="text" value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)} placeholder="Parol (avtomatik)" />
                </div>
              </div>
              {error && <p className="bap-xeta">{error}</p>}
              {successMessage && <p className="bap-ugurlu">{successMessage}</p>}
              <button className="bap-btn-primary" onClick={handleAddUser}>
                <FaPlus /> İşçi əlavə et
              </button>
            </div>

            <div className="bap-list">
              {users.length === 0 ? (
                <p className="bap-bos">Hələ işçi yoxdur</p>
              ) : (
                users.map((u) => (
                  <div key={u.login} className="bap-list-item">
                    <div className="bap-list-item-info">
                      <span className="bap-list-item-ad">
                        {u.fullName}
                        {u.rank && <span style={{ fontSize: '11px', color: 'var(--accent)', marginLeft: 6 }}>• {u.rank}</span>}
                      </span>
                      <span className="bap-list-item-meta">
                        {u.login} • {getRoleDisplayName(u.role)}
                        {u.fatherName && ` • Ata adı: ${u.fatherName}`}
                        {u.position && ` • ${u.position}`}
                      </span>
                      <span className="bap-list-item-parol">
                        🔑 Parol:{" "}
                        <span className="parol-text">{visiblePasswords.includes(u.login) ? u.password : "••••••••"}</span>
                        <button className="bap-btn-icon" onClick={() => togglePasswordVisibility(u.login)} title={visiblePasswords.includes(u.login) ? "Gizlət" : "Göstər"}>
                          {visiblePasswords.includes(u.login) ? <FaEyeSlash /> : <FaEye />}
                        </button>
                        <button className="bap-btn-icon" onClick={() => { setPasswordEditingLogin(u.login); setNewPassword(""); setConfirmNewPassword(""); setEditingUserLogin(null); }} title="Parolu dəyişdir">
                          <FaKey />
                        </button>
                      </span>

                      {/* PAROL DƏYİŞDİR */}
                      {passwordEditingLogin === u.login && (
                        <div style={{ marginTop: 8, padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-primary)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            <div className="bap-form-group">
                              <label>Yeni parol</label>
                              <input type="password" placeholder="Yeni parol" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoFocus style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                            <div className="bap-form-group">
                              <label>Parolu təkrarla</label>
                              <input type="password" placeholder="Parolu təkrarla" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button className="bap-btn-primary bap-btn-sm" onClick={() => handleChangePassword(u.login)}>Təsdiqlə</button>
                            <button className="bap-btn-cancel bap-btn-sm" onClick={() => { setPasswordEditingLogin(null); setNewPassword(""); setConfirmNewPassword(""); setError(""); }}>Ləğv et</button>
                          </div>
                        </div>
                      )}

                      {/* REDAKTƏ */}
                      {editingUserLogin === u.login && (
                        <div style={{ marginTop: 8, padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-primary)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            <div className="bap-form-group">
                              <label>Ad Soyad</label>
                              <input type="text" placeholder="Ad Soyad" value={editFullName} onChange={(e) => setEditFullName(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                            <div className="bap-form-group">
                              <label>Ata adı</label>
                              <input type="text" placeholder="Ata adı" value={editFatherName} onChange={(e) => setEditFatherName(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                            <div className="bap-form-group">
                              <label>Rütbə</label>
                              <RankSelect value={editRank} onChange={setEditRank} style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                            <div className="bap-form-group">
                              <label>Vəzifə</label>
                              <input type="text" placeholder="Vəzifə" value={editPosition} onChange={(e) => setEditPosition(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button className="bap-btn-primary bap-btn-sm" onClick={() => handleEditUser(u.login)}>Yadda saxla</button>
                            <button className="bap-btn-cancel bap-btn-sm" onClick={() => setEditingUserLogin(null)}>Ləğv et</button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="bap-btn-icon"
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
                      <button className="bap-btn-delete" onClick={() => handleDeleteUser(u.login)}><FaTrash /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* PERFORMANS */}
        {activePage === "performans" && (
          <div className="bap-page">
            <h2 className="bap-page-title">Performans</h2>
            <PerformancePanel users={users} currentUser={currentUser} />
          </div>
        )}

        {/* ELANLAR */}
        {activePage === "elanlar" && (
          <div className="bap-page">
            <h2 className="bap-page-title">Elanlar</h2>
            <AnnouncementPanel users={users} currentUser={currentUser} />
          </div>
        )}
      </div>
    </div>
  );
}

export default DepartmentAdminPanel;
