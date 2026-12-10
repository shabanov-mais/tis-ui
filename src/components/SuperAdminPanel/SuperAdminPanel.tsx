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
import type { Company, User, Bolme } from "../../services/dataService";
import {
  muessiselerAPI,
  bolmelerAPI,
  usersAPI,
  authAPI,
  mapMuessiseDto,
  mapBolmeDto,
  mapUserDto,
  getRoleDisplayName,
} from "../../services/api";
import "./SuperAdminPanel.css";
import StatsCards from "../shared/StatsCards";
import PerformansPanel from "../shared/PerformansPanel";
import ElanPanel from "../shared/ElanPanel";
import ActivityLog from "../shared/ActivityLog";
import { addLog } from "../shared/logHelper";
import RankSelect from "../shared/RankSelect";

interface SuperAdminPanelProps {
  currentUser: User;
  onLogout: () => void;
}

const generateLoginParol = (adSoyad: string) => {
  const hisseler = adSoyad.trim().split(" ");
  if (hisseler.length < 2) return { login: "", parol: "" };
  const ad = hisseler[0];
  const soyad = hisseler[1];
  const login = (ad.charAt(0) + "." + soyad)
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
  const parol =
    soyad.charAt(0).toUpperCase() + soyad.slice(1).toLowerCase() + "123";
  return { login, parol };
};

function SuperAdminPanel({ currentUser, onLogout }: SuperAdminPanelProps) {
  type PageType =
    | "companies"
    | "users"
    | "bolmeler"
    | "performans"
    | "elanlar"
    | "aktivlik";
  const [activePage, setActivePage] = useState<PageType>("companies");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [bolmeler, setBolmeler] = useState<Bolme[]>([]);

  // Müəssisə formu
  const [newCompanyAd, setNewCompanyAd] = useState("");
  const [newCompanyAdminLogin, setNewCompanyAdminLogin] = useState("");
  const [newCompanyAdminParol, setNewCompanyAdminParol] = useState("");
  const [newCompanyAdminAdSoyad, setNewCompanyAdminAdSoyad] = useState("");
  const [newCompanyLogo, setNewCompanyLogo] = useState<string | undefined>(
    undefined,
  );

  // Müəssisə redaktə
  const [editCompanyId, setEditCompanyId] = useState<string | null>(null);
  const [editCompanyAd, setEditCompanyAd] = useState("");
  const [editCompanyLogo, setEditCompanyLogo] = useState<string | undefined>(
    undefined,
  );

  // Bölmə formu
  const [newBolmeAd, setNewBolmeAd] = useState("");
  const [newBolmeCompanyId, setNewBolmeCompanyId] = useState("");
  const [newBolmeAdminLogin, setNewBolmeAdminLogin] = useState("");
  const [newBolmeAdminParol, setNewBolmeAdminParol] = useState("");
  const [newBolmeAdminAdSoyad, setNewBolmeAdminAdSoyad] = useState("");

  // Bölmə redaktə
  const [redakteBolmeId, setRedakteBolmeId] = useState<string | null>(null);
  const [redakteBolmeAd, setRedakteBolmeAd] = useState("");

  // İstifadəçi formu
  const [newUserLogin, setNewUserLogin] = useState("");
  const [newUserParol, setNewUserParol] = useState("");
  const [newUserAdSoyad, setNewUserAdSoyad] = useState("");
  const [newUserAtaAdi, setNewUserAtaAdi] = useState("");
  const [newUserRutbe, setNewUserRutbe] = useState("");
  const [newUserVezife, setNewUserVezife] = useState("");
  const [newUserRol, setNewUserRol] = useState("İşçi");
  const [newUserCompanyId, setNewUserCompanyId] = useState("");
  const [newUserBolmeId, setNewUserBolmeId] = useState("");

  // İstifadəçi redaktə
  const [redakteUserId, setRedakteUserId] = useState<string | null>(null);
  const [redakteAdSoyad, setRedakteAdSoyad] = useState("");
  const [redakteAtaAdi, setRedakteAtaAdi] = useState("");
  const [redakteRutbe, setRedakteRutbe] = useState("");
  const [redakteVezife, setRedakteVezife] = useState("");

  const [xeta, setXeta] = useState("");
  const [ugurlu, setUgurlu] = useState("");
  const [yeniParolTekrar, setYeniParolTekrar] = useState("");
  const [gorunenParollar, setGorunenParollar] = useState<string[]>([]);
  const [parolDeyisenLogin, setParolDeyisenLogin] = useState<string | null>(
    null,
  );
  const [yeniParol, setYeniParol] = useState("");

  const loadData = async () => {
    try {
      const [mData, bData, uData] = await Promise.all([
        muessiselerAPI.getAll(),
        bolmelerAPI.getAll(),
        usersAPI.getAll(),
      ]);
      setCompanies((mData || []).map(mapMuessiseDto) as Company[]);
      setBolmeler((bData || []).map(mapBolmeDto) as Bolme[]);
      setUsers((uData || []).map(mapUserDto) as User[]);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showUgurlu = (msg: string) => {
    setUgurlu(msg);
    setTimeout(() => setUgurlu(""), 3000);
  };

  const handleAddCompany = async () => {
    if (
      !newCompanyAd.trim() ||
      !newCompanyAdminLogin.trim() ||
      !newCompanyAdminParol.trim() ||
      !newCompanyAdminAdSoyad.trim()
    ) {
      setXeta("Bütün sahələri doldurun");
      return;
    }
    try {
      await muessiselerAPI.create({
        Ad: newCompanyAd.trim(),
        AdminFullName: newCompanyAdminAdSoyad.trim(),
        AdminUsername: newCompanyAdminLogin.trim(),
        AdminPassword: newCompanyAdminParol.trim(),
        Logo: newCompanyLogo,
      });
      setNewCompanyAd("");
      setNewCompanyAdminLogin("");
      setNewCompanyAdminParol("");
      setNewCompanyAdminAdSoyad("");
      setNewCompanyLogo(undefined);
      setXeta("");
      addLog(
        "istifadeci_yarat",
        currentUser.adSoyad,
        currentUser.login,
        `"${newCompanyAd}" müəssisəsini yaratdı`,
      );
      showUgurlu("Müəssisə uğurla yaradıldı");
      await loadData();
    } catch (err: any) {
      setXeta(err.message || "Xəta baş verdi");
    }
  };

  const handleDeleteCompany = async (companyId: string) => {
    const silinen = companies.find((c) => c.id === companyId);
    try {
      await muessiselerAPI.delete(companyId);
      addLog(
        "istifadeci_sil",
        currentUser.adSoyad,
        currentUser.login,
        `"${silinen?.ad || companyId}" müəssisəsini sildi`,
      );
      showUgurlu("Müəssisə silindi");
      await loadData();
    } catch (err: any) {
      setXeta(err.message || "Xəta baş verdi");
    }
  };

  const handleEditCompany = async (companyId: string) => {
    try {
      await muessiselerAPI.update(companyId, {
        Ad: editCompanyAd,
        Logo: editCompanyLogo !== undefined ? editCompanyLogo : undefined,
      });
      setEditCompanyId(null);
      setEditCompanyAd("");
      setEditCompanyLogo(undefined);
      showUgurlu("Müəssisə uğurla yeniləndi");
      await loadData();
    } catch (err: any) {
      setXeta(err.message || "Xəta baş verdi");
    }
  };

  const handleAddBolme = async () => {
    if (
      !newBolmeAd.trim() ||
      !newBolmeCompanyId ||
      !newBolmeAdminLogin.trim() ||
      !newBolmeAdminParol.trim() ||
      !newBolmeAdminAdSoyad.trim()
    ) {
      setXeta("Bütün sahələri doldurun");
      return;
    }
    try {
      await bolmelerAPI.create({
        Ad: newBolmeAd.trim(),
        MuessiseId: newBolmeCompanyId,
        AdminFullName: newBolmeAdminAdSoyad.trim(),
        AdminUsername: newBolmeAdminLogin.trim(),
        AdminPassword: newBolmeAdminParol.trim(),
      });
      setNewBolmeAd("");
      setNewBolmeCompanyId("");
      setNewBolmeAdminLogin("");
      setNewBolmeAdminParol("");
      setNewBolmeAdminAdSoyad("");
      setXeta("");
      addLog(
        "istifadeci_yarat",
        currentUser.adSoyad,
        currentUser.login,
        `"${newBolmeAd}" bölməsini yaratdı`,
      );
      showUgurlu("Bölmə uğurla yaradıldı");
      await loadData();
    } catch (err: any) {
      setXeta(err.message || "Xəta baş verdi");
    }
  };

  const handleDeleteBolme = async (bolmeId: string) => {
    try {
      await bolmelerAPI.delete(bolmeId);
      showUgurlu("Bölmə silindi");
      await loadData();
    } catch (err: any) {
      setXeta(err.message || "Xəta baş verdi");
    }
  };

  const handleRedakteBolme = async (bolmeId: string) => {
    if (!redakteBolmeAd.trim()) return;
    try {
      await bolmelerAPI.update(bolmeId, { Ad: redakteBolmeAd.trim() });
      setRedakteBolmeId(null);
      setRedakteBolmeAd("");
      showUgurlu("Bölmə adı dəyişdirildi");
      await loadData();
    } catch (err: any) {
      setXeta(err.message || "Xəta baş verdi");
    }
  };

  const handleAddUser = async () => {
    if (
      !newUserLogin.trim() ||
      !newUserParol.trim() ||
      !newUserAdSoyad.trim() ||
      !newUserCompanyId
    ) {
      setXeta("Bütün məcburi sahələri doldurun");
      return;
    }
    if (users.find((u) => u.login === newUserLogin.trim())) {
      setXeta("Bu login artıq istifadə olunub");
      return;
    }
    try {
      await authAPI.register({
        FullName: newUserAdSoyad.trim(),
        Username: newUserLogin.trim(),
        Password: newUserParol.trim(),
        Role: newUserRol,
        AtaAdi: newUserAtaAdi.trim(),
        Rutbe: newUserRutbe,
        Vezife: newUserVezife.trim(),
        MuessiseId: newUserCompanyId || null,
        BolmeId: newUserBolmeId || null,
      });
      setNewUserLogin("");
      setNewUserParol("");
      setNewUserAdSoyad("");
      setNewUserAtaAdi("");
      setNewUserRutbe("");
      setNewUserVezife("");
      setNewUserRol("İşçi");
      setNewUserCompanyId("");
      setNewUserBolmeId("");
      setXeta("");
      addLog(
        "istifadeci_yarat",
        currentUser.adSoyad,
        currentUser.login,
        `"${newUserAdSoyad}" istifadəçisini yaratdı`,
      );
      showUgurlu("İstifadəçi uğurla yaradıldı");
      await loadData();
    } catch (err: any) {
      setXeta(err.message || "Xəta baş verdi");
    }
  };

  const handleDeleteUser = async (login: string) => {
    const silinən = users.find((u) => u.login === login);
    if (!silinən?.id) return;
    try {
      await usersAPI.delete(silinən.id);
      addLog(
        "istifadeci_sil",
        currentUser.adSoyad,
        currentUser.login,
        `"${silinən.adSoyad}" istifadəçisini sildi`,
      );
      showUgurlu("İstifadəçi silindi");
      await loadData();
    } catch (err: any) {
      setXeta(err.message || "Xəta baş verdi");
    }
  };

  const handleRedakteUser = async (login: string) => {
    const user = users.find((u) => u.login === login);
    if (!user?.id) return;
    try {
      await usersAPI.update(user.id, {
        FullName: redakteAdSoyad.trim() || user.adSoyad,
        Role: user.rol,
        AtaAdi: redakteAtaAdi.trim() || user.ataAdi || "",
        Rutbe: redakteRutbe.trim() || user.rutbe || "",
        Vezife: redakteVezife.trim() || user.vezife || "",
      });
      setRedakteUserId(null);
      showUgurlu("İstifadəçi yeniləndi");
      await loadData();
    } catch (err: any) {
      setXeta(err.message || "Xəta baş verdi");
    }
  };

  const toggleParol = (login: string) => {
    setGorunenParollar((prev) =>
      prev.includes(login) ? prev.filter((l) => l !== login) : [...prev, login],
    );
  };

  const handleChangeParol = async (login: string) => {
    if (!yeniParol.trim()) {
      setXeta("Yeni parolu daxil edin");
      return;
    }
    if (yeniParol !== yeniParolTekrar) {
      setXeta("Parollar uyğun gəlmir");
      return;
    }
    const user = users.find((u) => u.login === login);
    if (!user?.id) {
      setXeta("İstifadəçi tapılmadı");
      return;
    }
    try {
      await usersAPI.update(user.id, {
        FullName: user.adSoyad,
        Role: user.rol,
        NewPassword: yeniParol.trim(),
      });
      setParolDeyisenLogin(null);
      setYeniParol("");
      setYeniParolTekrar("");
      setXeta("");
      showUgurlu("Parol uğurla dəyişdirildi");
    } catch (err: any) {
      setXeta(err.message || "Xəta baş verdi");
    }
  };

  return (
    <div className="sa-container">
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
                    value={newCompanyAd}
                    onChange={(e) => setNewCompanyAd(e.target.value)}
                    placeholder="Müəssisənin adı"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Müəssisə rəhbəri adı soyadı *</label>
                  <input
                    type="text"
                    value={newCompanyAdminAdSoyad}
                    onChange={(e) => setNewCompanyAdminAdSoyad(e.target.value)}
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
                    value={newCompanyAdminParol}
                    onChange={(e) => setNewCompanyAdminParol(e.target.value)}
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
              {xeta && activePage === "companies" && (
                <p className="sa-xeta">{xeta}</p>
              )}
              {ugurlu && <p className="sa-ugurlu">{ugurlu}</p>}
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
                        <span className="sa-list-item-ad">{c.ad}</span>
                      </div>
                      <span className="sa-list-item-meta">
                        Müəssisə rəhbəri: {c.adminLogin} • {c.yaranmaTarixi}
                      </span>
                      <span className="sa-list-item-meta">
                        {bolmeler.filter((b) => b.companyId === c.id).length}{" "}
                        bölmə •{" "}
                        {users.filter((u) => u.companyId === c.id).length}{" "}
                        istifadəçi
                      </span>
                      {editCompanyId === c.id && (
                        <div className="sa-edit-form">
                          <input
                            type="text"
                            value={editCompanyAd}
                            onChange={(e) => setEditCompanyAd(e.target.value)}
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
                                setEditCompanyAd("");
                                setEditCompanyLogo(undefined);
                                setXeta("");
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
                          setEditCompanyAd(c.ad);
                          setEditCompanyLogo(undefined);
                          setXeta("");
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
                    value={newBolmeCompanyId}
                    onChange={(e) => setNewBolmeCompanyId(e.target.value)}
                  >
                    <option value="">Müəssisə seçin</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.ad}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sa-form-group">
                  <label>Bölmə adı *</label>
                  <input
                    type="text"
                    value={newBolmeAd}
                    onChange={(e) => setNewBolmeAd(e.target.value)}
                    placeholder="Bölmənin adı"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Bölmə rəhbəri adı soyadı *</label>
                  <input
                    type="text"
                    value={newBolmeAdminAdSoyad}
                    onChange={(e) => setNewBolmeAdminAdSoyad(e.target.value)}
                    placeholder="Ad Soyad"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Bölmə rəhbəri login *</label>
                  <input
                    type="text"
                    value={newBolmeAdminLogin}
                    onChange={(e) => setNewBolmeAdminLogin(e.target.value)}
                    placeholder="Login"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Bölmə rəhbəri parol *</label>
                  <input
                    type="password"
                    value={newBolmeAdminParol}
                    onChange={(e) => setNewBolmeAdminParol(e.target.value)}
                    placeholder="Parol"
                  />
                </div>
              </div>
              {xeta && activePage === "bolmeler" && (
                <p className="sa-xeta">{xeta}</p>
              )}
              {ugurlu && <p className="sa-ugurlu">{ugurlu}</p>}
              <button className="sa-btn-primary" onClick={handleAddBolme}>
                <FaPlus /> Bölmə yarat
              </button>
            </div>

            <div className="sa-list">
              {bolmeler.length === 0 ? (
                <p className="sa-bos">Hələ bölmə yoxdur</p>
              ) : (
                companies.map((c) => {
                  const cBolmeler = bolmeler.filter(
                    (b) => b.companyId === c.id,
                  );
                  if (cBolmeler.length === 0) return null;
                  return (
                    <div key={c.id} className="sa-group">
                      <p className="sa-group-title">{c.ad}</p>
                      {cBolmeler.map((b) => (
                        <div key={b.id} className="sa-list-item">
                          <div className="sa-list-item-info">
                            {redakteBolmeId === b.id ? (
                              <div className="sa-redakte-row">
                                <input
                                  type="text"
                                  value={redakteBolmeAd}
                                  onChange={(e) =>
                                    setRedakteBolmeAd(e.target.value)
                                  }
                                  className="sa-edit-input"
                                  autoFocus
                                />
                                <button
                                  className="sa-btn-primary sa-btn-sm"
                                  onClick={() => handleRedakteBolme(b.id)}
                                >
                                  Saxla
                                </button>
                                <button
                                  className="sa-btn-cancel sa-btn-sm"
                                  onClick={() => {
                                    setRedakteBolmeId(null);
                                    setRedakteBolmeAd("");
                                  }}
                                >
                                  Ləğv et
                                </button>
                              </div>
                            ) : (
                              <>
                                <span className="sa-list-item-ad">{b.ad}</span>
                                <span className="sa-list-item-meta">
                                  {
                                    users.filter((u) => u.bolmeId === b.id)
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
                                setRedakteBolmeId(b.id);
                                setRedakteBolmeAd(b.ad);
                              }}
                              title="Redaktə et"
                            >
                              <FaPencilAlt />
                            </button>
                            <button
                              className="sa-btn-delete"
                              onClick={() => handleDeleteBolme(b.id)}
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
                    value={newUserAdSoyad}
                    onChange={(e) => {
                      setNewUserAdSoyad(e.target.value);
                      const { login, parol } = generateLoginParol(
                        e.target.value,
                      );
                      if (login) {
                        setNewUserLogin(login);
                        setNewUserParol(parol);
                      }
                    }}
                    placeholder="Ad Soyad"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Ata adı</label>
                  <input
                    type="text"
                    value={newUserAtaAdi}
                    onChange={(e) => setNewUserAtaAdi(e.target.value)}
                    placeholder="Ata adı"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Rütbə</label>
                  <RankSelect value={newUserRutbe} onChange={setNewUserRutbe} />
                </div>
                <div className="sa-form-group">
                  <label>Vəzifə</label>
                  <input
                    type="text"
                    value={newUserVezife}
                    onChange={(e) => setNewUserVezife(e.target.value)}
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
                    value={newUserParol}
                    onChange={(e) => setNewUserParol(e.target.value)}
                    placeholder="Parol (avtomatik)"
                  />
                </div>
                <div className="sa-form-group">
                  <label>Rol *</label>
                  <select
                    value={newUserRol}
                    onChange={(e) => setNewUserRol(e.target.value)}
                  >
                    <option value="İşçi">İşçi</option>
                    <option value="BolmeAdmin">Bölmə rəhbəri</option>
                    <option value="Admin">Müəssisə rəhbəri</option>
                  </select>
                </div>
                <div className="sa-form-group">
                  <label>Müəssisə *</label>
                  <select
                    value={newUserCompanyId}
                    onChange={(e) => {
                      setNewUserCompanyId(e.target.value);
                      setNewUserBolmeId("");
                    }}
                  >
                    <option value="">Müəssisə seçin</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.ad}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sa-form-group">
                  <label>Bölmə</label>
                  <select
                    value={newUserBolmeId}
                    onChange={(e) => setNewUserBolmeId(e.target.value)}
                    disabled={!newUserCompanyId}
                  >
                    <option value="">Bölmə seçin (istəyə görə)</option>
                    {bolmeler
                      .filter((b) => b.companyId === newUserCompanyId)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.ad}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              {xeta && activePage === "users" && (
                <p className="sa-xeta">{xeta}</p>
              )}
              {ugurlu && <p className="sa-ugurlu">{ugurlu}</p>}
              <button className="sa-btn-primary" onClick={handleAddUser}>
                <FaPlus /> İstifadəçi yarat
              </button>
            </div>

            <div className="sa-list">
              {users.filter((u) => u.rol !== "SuperAdmin").length === 0 ? (
                <p className="sa-bos">Hələ istifadəçi yoxdur</p>
              ) : (
                companies.map((c) => {
                  const cUsers = users.filter((u) => u.companyId === c.id);
                  if (cUsers.length === 0) return null;
                  return (
                    <div key={c.id} className="sa-group">
                      <p className="sa-group-title">{c.ad}</p>
                      {cUsers.map((u) => (
                        <div key={u.login} className="sa-list-item">
                          <div className="sa-list-item-info">
                            <span className="sa-list-item-ad">
                              {u.adSoyad}
                              {u.rutbe && (
                                <span className="sa-rutbe-badge">
                                  {" "}
                                  • {u.rutbe}
                                </span>
                              )}
                            </span>
                            <span className="sa-list-item-meta">
                              {u.login} • {getRoleDisplayName(u.rol)}
                              {u.bolmeId &&
                                ` • ${bolmeler.find((b) => b.id === u.bolmeId)?.ad || ""}`}
                              {u.ataAdi && ` • Ata adı: ${u.ataAdi}`}
                              {u.vezife && ` • ${u.vezife}`}
                            </span>
                            <span className="sa-list-item-parol">
                              🔑 Parol:{" "}
                              <span className="parol-text">
                                {gorunenParollar.includes(u.login)
                                  ? u.parol
                                  : "••••••••"}
                              </span>
                              <button
                                className="sa-btn-icon"
                                onClick={() => toggleParol(u.login)}
                                title={
                                  gorunenParollar.includes(u.login)
                                    ? "Gizlət"
                                    : "Göstər"
                                }
                              >
                                {gorunenParollar.includes(u.login) ? (
                                  <FaEyeSlash />
                                ) : (
                                  <FaEye />
                                )}
                              </button>
                              <button
                                className="sa-btn-icon"
                                onClick={() => {
                                  setParolDeyisenLogin(u.login);
                                  setYeniParol("");
                                  setYeniParolTekrar("");
                                  setRedakteUserId(null);
                                }}
                                title="Parolu dəyişdir"
                              >
                                <FaKey />
                              </button>
                            </span>

                            {parolDeyisenLogin === u.login && (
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
                                      value={yeniParol}
                                      onChange={(e) =>
                                        setYeniParol(e.target.value)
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
                                      value={yeniParolTekrar}
                                      onChange={(e) =>
                                        setYeniParolTekrar(e.target.value)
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
                                    onClick={() => handleChangeParol(u.login)}
                                  >
                                    Təsdiqlə
                                  </button>
                                  <button
                                    className="sa-btn-cancel sa-btn-sm"
                                    onClick={() => {
                                      setParolDeyisenLogin(null);
                                      setYeniParol("");
                                      setYeniParolTekrar("");
                                      setXeta("");
                                    }}
                                  >
                                    Ləğv et
                                  </button>
                                </div>
                              </div>
                            )}

                            {redakteUserId === u.login && (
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
                                      value={redakteAdSoyad}
                                      onChange={(e) =>
                                        setRedakteAdSoyad(e.target.value)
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
                                      value={redakteAtaAdi}
                                      onChange={(e) =>
                                        setRedakteAtaAdi(e.target.value)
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
                                      value={redakteRutbe}
                                      onChange={setRedakteRutbe}
                                      style={{ padding: "6px 10px", fontSize: 12 }}
                                    />
                                  </div>
                                  <div className="sa-form-group">
                                    <label>Vəzifə</label>
                                    <input
                                      type="text"
                                      placeholder="Vəzifə"
                                      value={redakteVezife}
                                      onChange={(e) =>
                                        setRedakteVezife(e.target.value)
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
                                    onClick={() => handleRedakteUser(u.login)}
                                  >
                                    Yadda saxla
                                  </button>
                                  <button
                                    className="sa-btn-cancel sa-btn-sm"
                                    onClick={() => setRedakteUserId(null)}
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
                                setRedakteUserId(u.login);
                                setRedakteAdSoyad(u.adSoyad);
                                setRedakteAtaAdi(u.ataAdi || "");
                                setRedakteRutbe(u.rutbe || "");
                                setRedakteVezife(u.vezife || "");
                                setParolDeyisenLogin(null);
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
            <PerformansPanel users={users} currentUser={currentUser} />
          </div>
        )}

        {activePage === "elanlar" && (
          <div className="sa-page">
            <h2 className="sa-page-title">Elanlar</h2>
            <ElanPanel users={users} currentUser={currentUser} />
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
