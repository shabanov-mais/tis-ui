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
} from "react-icons/fa";
import type { Company, Bolme, User } from "../../services/dataService";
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
import "./MuessiseAdminPanel.css";
import StatsCards from "../shared/StatsCards";
import PerformansPanel from "../shared/PerformansPanel";
import ElanPanel from "../shared/ElanPanel";
import { addLog } from "../shared/logHelper";
import RankSelect from "../shared/RankSelect";
import { appAlert } from "../../services/dialogService";

interface Props {
  currentUser: User;
  onLogout: () => void;
  onGoToDashboard: () => void;
}

const generateLoginParol = (adSoyad: string) => {
  const hisseler = adSoyad.trim().split(" ");
  if (hisseler.length < 2) return { login: "", parol: "" };
  const ad = hisseler[0];
  const soyad = hisseler[1];
  const login = (ad.charAt(0) + "." + soyad)
    .toLowerCase()
    .replace(/ə/g, "e").replace(/ş/g, "s").replace(/ç/g, "c")
    .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o")
    .replace(/ı/g, "i").replace(/İ/g, "i").replace(/Ə/g, "e")
    .replace(/Ş/g, "s").replace(/Ç/g, "c").replace(/Ğ/g, "g")
    .replace(/Ü/g, "u").replace(/Ö/g, "o");
  const parol = soyad.charAt(0).toUpperCase() + soyad.slice(1).toLowerCase() + "123";
  return { login, parol };
};

function MuessiseAdminPanel({ currentUser, onLogout, onGoToDashboard }: Props) {
  type PageType = "bolmeler" | "users" | "performans" | "elanlar";
  const [activePage, setActivePage] = useState<PageType>("bolmeler");
  const [company, setCompany] = useState<Company | null>(null);
  const [bolmeler, setBolmeler] = useState<Bolme[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [newBolmeAd, setNewBolmeAd] = useState("");
  const [newBolmeAdminLogin, setNewBolmeAdminLogin] = useState("");
  const [newBolmeAdminParol, setNewBolmeAdminParol] = useState("");
  const [newBolmeAdminAdSoyad, setNewBolmeAdminAdSoyad] = useState("");

  const [newUserLogin, setNewUserLogin] = useState("");
  const [newUserParol, setNewUserParol] = useState("");
  const [newUserAdSoyad, setNewUserAdSoyad] = useState("");
  const [newUserAtaAdi, setNewUserAtaAdi] = useState("");
  const [newUserRutbe, setNewUserRutbe] = useState("");
  const [newUserVezife, setNewUserVezife] = useState("");
  const [newUserRol, setNewUserRol] = useState("İşçi");
  const [newUserBolmeId, setNewUserBolmeId] = useState("");

  const [xeta, setXeta] = useState("");
  const [ugurlu, setUgurlu] = useState("");

  const [gorunenParollar, setGorunenParollar] = useState<string[]>([]);
  const [parolDeyisenLogin, setParolDeyisenLogin] = useState<string | null>(null);
  const [yeniParol, setYeniParol] = useState("");
  const [yeniParolTekrar, setYeniParolTekrar] = useState("");

  const [redakteUserId, setRedakteUserId] = useState<string | null>(null);
  const [redakteAdSoyad, setRedakteAdSoyad] = useState("");
  const [redakteRutbe, setRedakteRutbe] = useState("");
  const [redakteVezife, setRedakteVezife] = useState("");
  const [redakteAtaAdi, setRedakteAtaAdi] = useState("");

  const [redakteBolmeId, setRedakteBolmeId] = useState<string | null>(null);
  const [redakteBolmeAd, setRedakteBolmeAd] = useState("");

  const [muessiseAdDeyis, setMuessiseAdDeyis] = useState(false);
  const [yeniMuessiseAd, setYeniMuessiseAd] = useState("");
  const [yeniMuessiseLogo, setYeniMuessiseLogo] = useState("");

  const loadData = async () => {
    const companyId = currentUser.companyId;

    try {
      const bData = await bolmelerAPI.getAll(companyId);
      setBolmeler((bData || []).map(mapBolmeDto) as Bolme[]);
    } catch {
      setBolmeler([]);
    }

    try {
      const uData = await usersAPI.getAll();
      setUsers((uData || []).map(mapUserDto) as User[]);
    } catch {
      setUsers([]);
    }

    if (companyId) {
      try {
        const cData = await muessiselerAPI.getById(companyId);
        if (cData) setCompany(mapMuessiseDto(cData) as Company);
      } catch {
        setCompany({ id: companyId, ad: currentUser.adSoyad, adminLogin: currentUser.login, yaranmaTarixi: "" });
      }
    }
  };

  useEffect(() => { loadData(); }, [currentUser.login]);

  const showUgurlu = (msg: string) => {
    setUgurlu(msg);
    setXeta("");
    setTimeout(() => setUgurlu(""), 3000);
  };

  const handleAddBolme = async () => {
    if (!company) return;
    if (!newBolmeAd.trim() || !newBolmeAdminLogin.trim() || !newBolmeAdminParol.trim() || !newBolmeAdminAdSoyad.trim()) {
      setXeta("Bütün sahələri doldurun"); return;
    }
    try {
      await bolmelerAPI.create({
        Ad: newBolmeAd.trim(), MuessiseId: company.id,
        AdminFullName: newBolmeAdminAdSoyad.trim(),
        AdminUsername: newBolmeAdminLogin.trim(),
        AdminPassword: newBolmeAdminParol.trim(),
      });
      setNewBolmeAd(""); setNewBolmeAdminLogin(""); setNewBolmeAdminParol(""); setNewBolmeAdminAdSoyad(""); setXeta("");
      addLog("istifadeci_yarat", currentUser.adSoyad, currentUser.login, `"${newBolmeAd}" bölməsini yaratdı`);
      showUgurlu("Bölmə uğurla yaradıldı");
      await loadData();
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  const handleDeleteBolme = async (bolmeId: string) => {
    const silinen = bolmeler.find((b) => b.id === bolmeId);
    try {
      await bolmelerAPI.delete(bolmeId);
      addLog("istifadeci_sil", currentUser.adSoyad, currentUser.login, `"${silinen?.ad || bolmeId}" bölməsini sildi`);
      showUgurlu("Bölmə silindi");
      await loadData();
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  const handleRedakteBolme = async (bolmeId: string) => {
    if (!redakteBolmeAd.trim()) return;
    try {
      await bolmelerAPI.update(bolmeId, { Ad: redakteBolmeAd.trim() });
      setRedakteBolmeId(null); setRedakteBolmeAd("");
      showUgurlu("Bölmə adı dəyişdirildi");
      await loadData();
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  const handleMuessiseYenile = async () => {
    if (!company) return;
    try {
      const dto: any = {};
      if (yeniMuessiseAd.trim()) dto.Ad = yeniMuessiseAd.trim();
      if (yeniMuessiseLogo) dto.Logo = yeniMuessiseLogo;
      if (Object.keys(dto).length === 0) { setXeta("Ən azı birini dəyişin"); return; }
      await muessiselerAPI.update(company.id, dto);
      setMuessiseAdDeyis(false); setYeniMuessiseAd(""); setYeniMuessiseLogo("");
      showUgurlu("Müəssisə məlumatları yeniləndi");
      await loadData();
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  const handleAddUser = async () => {
    if (!newUserLogin.trim() || !newUserParol.trim() || !newUserAdSoyad.trim() || !newUserBolmeId) {
      setXeta("Bütün məcburi sahələri doldurun"); return;
    }
    if (users.find((u: any) => u.login === newUserLogin.trim())) {
      setXeta("Bu login artıq istifadə olunub"); return;
    }
    try {
      await authAPI.register({
        FullName: newUserAdSoyad.trim(), Username: newUserLogin.trim(),
        Password: newUserParol.trim(), Role: newUserRol,
        AtaAdi: newUserAtaAdi.trim(), Rutbe: newUserRutbe,
        Vezife: newUserVezife.trim(),
        MuessiseId: company?.id, BolmeId: newUserBolmeId,
      });
      setNewUserLogin(""); setNewUserParol(""); setNewUserAdSoyad(""); setNewUserAtaAdi(""); setNewUserRutbe(""); setNewUserVezife(""); setNewUserRol("İşçi"); setNewUserBolmeId(""); setXeta("");
      addLog("istifadeci_yarat", currentUser.adSoyad, currentUser.login, `"${newUserAdSoyad}" istifadəçisini yaratdı`);
      showUgurlu("İstifadəçi uğurla yaradıldı");
      await loadData();
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  const handleDeleteUser = async (login: string) => {
    const silinən = users.find((u) => u.login === login);
    if (!silinən?.id) return;
    try {
      await usersAPI.delete(silinən.id);
      addLog("istifadeci_sil", currentUser.adSoyad, currentUser.login, `"${silinən.adSoyad}" istifadəçisini sildi`);
      showUgurlu("İstifadəçi silindi");
      await loadData();
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  const handleRedakteUser = async (login: string) => {
    const user = users.find(u => u.login === login);
    if (!user?.id) return;
    try {
      await usersAPI.update(user.id, {
        FullName: redakteAdSoyad.trim() || user.adSoyad, Role: user.rol,
        AtaAdi: redakteAtaAdi.trim() || user.ataAdi || "",
        Rutbe: redakteRutbe.trim() || user.rutbe || "",
        Vezife: redakteVezife.trim() || user.vezife || "",
      });
      setRedakteUserId(null);
      showUgurlu("İstifadəçi yeniləndi");
      await loadData();
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  const toggleParol = (login: string) => {
    setGorunenParollar((prev) =>
      prev.includes(login) ? prev.filter((l) => l !== login) : [...prev, login]
    );
  };

  const handleChangeParol = async (login: string) => {
    if (!yeniParol.trim()) { setXeta("Yeni parolu daxil edin"); return; }
    if (yeniParol !== yeniParolTekrar) { setXeta("Parollar uyğun gəlmir"); return; }
    const user = users.find((u) => u.login === login);
    if (!user?.id) { setXeta("İstifadəçi tapılmadı"); return; }
    try {
      await usersAPI.update(user.id, { FullName: user.adSoyad, Role: user.rol, NewPassword: yeniParol.trim() });
      setParolDeyisenLogin(null); setYeniParol(""); setYeniParolTekrar(""); setXeta("");
      showUgurlu("Parol uğurla dəyişdirildi");
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  if (!company) {
    return (
      <div className="map-container">
        <p className="map-yuklenme">Müəssisə məlumatları yüklənir...</p>
      </div>
    );
  }

  return (
    <div className="map-container">
      <div className="map-sidebar">
        {(company as any).logo
          ? <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '8px 0' }}>
              <img src={(company as any).logo} alt="logo" style={{ maxHeight: 56, maxWidth: 130, objectFit: 'contain' }} />
            </div>
          : <div className="map-logo">TİS</div>
        }
        <div className="map-company-name">{company.ad}</div>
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
              {muessiseAdDeyis ? (
                <div className="map-redakte-form">
                  <div className="map-redakte-row">
                    <input type="text" value={yeniMuessiseAd} onChange={(e) => setYeniMuessiseAd(e.target.value)} placeholder={company.ad} className="map-inline-input map-inline-input-full" />
                  </div>
                  <div className="map-redakte-row">
                    {yeniMuessiseLogo && <img src={yeniMuessiseLogo} alt="logo" className="map-redakte-logo-preview" />}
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
                          setYeniMuessiseLogo(base64);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {yeniMuessiseLogo && <button className="map-btn-icon map-logo-sil-btn" onClick={() => setYeniMuessiseLogo("")} title="Logoyu sil"><FaTrash /></button>}
                    <span className="map-redakte-hint">Logo dəyiş (istəyə görə)</span>
                  </div>
                  {xeta && <p className="map-xeta map-xeta-no-margin">{xeta}</p>}
                  <div className="map-redakte-row">
                    <button className="map-btn-primary map-btn-sm" onClick={handleMuessiseYenile}>Saxla</button>
                    <button className="map-btn-cancel map-btn-sm" onClick={() => { setMuessiseAdDeyis(false); setYeniMuessiseAd(""); setYeniMuessiseLogo(""); setXeta(""); }}>Ləğv et</button>
                  </div>
                </div>
              ) : (
                <div className="map-redakte-row">
                  {(company as any).logo && <img src={(company as any).logo} alt="logo" className="map-company-logo" />}
                  <h2 className="map-page-title map-page-title-no-margin">Bölmələr — {company.ad}</h2>
                  <button className="map-btn-icon" onClick={() => { setMuessiseAdDeyis(true); setYeniMuessiseAd(company.ad); }} title="Müəssisəni redaktə et"><FaPencilAlt /></button>
                </div>
              )}
            </div>

            <StatsCards currentUser={currentUser} allowedLogins={users.map((u) => u.login)} />

            <div className="map-card">
              <h3 className="map-card-title">Yeni bölmə yarat</h3>
              <div className="map-form-grid">
                <div className="map-form-group"><label>Bölmə adı *</label><input type="text" value={newBolmeAd} onChange={(e) => setNewBolmeAd(e.target.value)} placeholder="Bölmənin adı" /></div>
                <div className="map-form-group"><label>Bölmə rəhbəri adı soyadı *</label><input type="text" value={newBolmeAdminAdSoyad} onChange={(e) => setNewBolmeAdminAdSoyad(e.target.value)} placeholder="Ad Soyad" /></div>
                <div className="map-form-group"><label>Bölmə rəhbəri login *</label><input type="text" value={newBolmeAdminLogin} onChange={(e) => setNewBolmeAdminLogin(e.target.value)} placeholder="Login" /></div>
                <div className="map-form-group"><label>Bölmə rəhbəri parol *</label><input type="password" value={newBolmeAdminParol} onChange={(e) => setNewBolmeAdminParol(e.target.value)} placeholder="Parol" /></div>
              </div>
              {xeta && <p className="map-xeta">{xeta}</p>}
              {ugurlu && <p className="map-ugurlu">{ugurlu}</p>}
              <button className="map-btn-primary" onClick={handleAddBolme}><FaPlus /> Bölmə yarat</button>
            </div>

            <div className="map-list">
              {bolmeler.length === 0 ? <p className="map-bos">Hələ bölmə yoxdur</p> : (
                bolmeler.map((b) => (
                  <div key={b.id} className="map-list-item">
                    <div className="map-list-item-info">
                      {redakteBolmeId === b.id ? (
                        <div className="map-redakte-row">
                          <input type="text" value={redakteBolmeAd} onChange={(e) => setRedakteBolmeAd(e.target.value)} className="map-inline-input" autoFocus />
                          <button className="map-btn-primary map-btn-sm" onClick={() => handleRedakteBolme(b.id)}>Saxla</button>
                          <button className="map-btn-cancel map-btn-sm" onClick={() => { setRedakteBolmeId(null); setRedakteBolmeAd(""); }}>Ləğv et</button>
                        </div>
                      ) : (
                        <>
                          <span className="map-list-item-ad">{b.ad}</span>
                          <span className="map-list-item-meta">Rəhbər: {b.adminLogin} • {users.filter((u) => u.bolmeId === b.id).length} işçi</span>
                        </>
                      )}
                    </div>
                    <div className="map-item-actions">
                      <button className="map-btn-icon" onClick={() => { setRedakteBolmeId(b.id); setRedakteBolmeAd(b.ad); }} title="Redaktə et"><FaPencilAlt /></button>
                      <button className="map-btn-delete" onClick={() => handleDeleteBolme(b.id)}><FaTrash /></button>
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
                <div className="map-form-group"><label>Ad Soyad *</label><input type="text" value={newUserAdSoyad} onChange={(e) => { setNewUserAdSoyad(e.target.value); const { login, parol } = generateLoginParol(e.target.value); if (login) { setNewUserLogin(login); setNewUserParol(parol); } }} placeholder="Ad Soyad" /></div>
                <div className="map-form-group"><label>Ata adı</label><input type="text" value={newUserAtaAdi} onChange={(e) => setNewUserAtaAdi(e.target.value)} placeholder="Ata adı" /></div>
                <div className="map-form-group"><label>Rütbə</label><RankSelect value={newUserRutbe} onChange={setNewUserRutbe} /></div>
                <div className="map-form-group"><label>Vəzifə</label><input type="text" value={newUserVezife} onChange={(e) => setNewUserVezife(e.target.value)} placeholder="Vəzifə" /></div>
                <div className="map-form-group"><label>Login *</label><input type="text" value={newUserLogin} onChange={(e) => setNewUserLogin(e.target.value)} placeholder="Login (avtomatik)" /></div>
                <div className="map-form-group"><label>Parol *</label><input type="text" value={newUserParol} onChange={(e) => setNewUserParol(e.target.value)} placeholder="Parol (avtomatik)" /></div>
                <div className="map-form-group"><label>Rol *</label><select value={newUserRol} onChange={(e) => setNewUserRol(e.target.value)}><option value="İşçi">İşçi</option><option value="BolmeAdmin">Bölmə rəhbəri</option></select></div>
                <div className="map-form-group"><label>Bölmə *</label><select value={newUserBolmeId} onChange={(e) => setNewUserBolmeId(e.target.value)}><option value="">Bölmə seçin</option>{bolmeler.map((b) => <option key={b.id} value={b.id}>{b.ad}</option>)}</select></div>
              </div>
              {xeta && <p className="map-xeta">{xeta}</p>}
              {ugurlu && <p className="map-ugurlu">{ugurlu}</p>}
              <button className="map-btn-primary" onClick={handleAddUser}><FaPlus /> İstifadəçi yarat</button>
            </div>

            <div className="map-list">
              {users.filter((u) => u.rol !== "Admin").length === 0 ? <p className="map-bos">Hələ istifadəçi yoxdur</p> : (
                bolmeler.map((b) => {
                  const bUsers = users.filter((u) => u.bolmeId === b.id);
                  if (bUsers.length === 0) return null;
                  return (
                    <div key={b.id} className="map-group">
                      <p className="map-group-title">{b.ad}</p>
                      {bUsers.map((u) => (
                        <div key={u.login} className="map-list-item">
                          <div className="map-list-item-info">
                            <span className="map-list-item-ad">
                              {u.adSoyad}
                              {u.rutbe && <span className="map-rutbe-badge">• {u.rutbe}</span>}
                            </span>
                            <span className="map-list-item-meta">{u.login} • {getRoleDisplayName(u.rol)}{u.ataAdi && ` • Ata adı: ${u.ataAdi}`}{u.vezife && ` • ${u.vezife}`}</span>
                            <span className="map-list-item-parol">
                              🔑 Parol: <span className="parol-text">{gorunenParollar.includes(u.login) ? u.parol : "••••••••"}</span>
                              <button className="map-btn-icon" onClick={() => toggleParol(u.login)} title={gorunenParollar.includes(u.login) ? "Gizlət" : "Göstər"}>{gorunenParollar.includes(u.login) ? <FaEyeSlash /> : <FaEye />}</button>
                              <button className="map-btn-icon" onClick={() => { setParolDeyisenLogin(u.login); setYeniParol(""); setYeniParolTekrar(""); setRedakteUserId(null); }} title="Parolu dəyişdir"><FaKey /></button>
                            </span>

                            {parolDeyisenLogin === u.login && (
                              <div style={{ marginTop: 8, padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-primary)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                  <div className="map-form-group">
                                    <label>Yeni parol</label>
                                    <input type="password" placeholder="Yeni parol" value={yeniParol} onChange={(e) => setYeniParol(e.target.value)} autoFocus style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                  <div className="map-form-group">
                                    <label>Parolu təkrarla</label>
                                    <input type="password" placeholder="Parolu təkrarla" value={yeniParolTekrar} onChange={(e) => setYeniParolTekrar(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: 8 }}>
                                  <button className="map-btn-primary map-btn-sm" onClick={() => handleChangeParol(u.login)}>Təsdiqlə</button>
                                  <button className="map-btn-cancel map-btn-sm" onClick={() => { setParolDeyisenLogin(null); setYeniParol(""); setYeniParolTekrar(""); setXeta(""); }}>Ləğv et</button>
                                </div>
                              </div>
                            )}

                            {redakteUserId === u.login && (
                              <div style={{ marginTop: 8, padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-primary)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                  <div className="map-form-group">
                                    <label>Ad Soyad</label>
                                    <input type="text" placeholder="Ad Soyad" value={redakteAdSoyad} onChange={(e) => setRedakteAdSoyad(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                  <div className="map-form-group">
                                    <label>Ata adı</label>
                                    <input type="text" placeholder="Ata adı" value={redakteAtaAdi} onChange={(e) => setRedakteAtaAdi(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                  <div className="map-form-group">
                                    <label>Rütbə</label>
                                    <RankSelect value={redakteRutbe} onChange={setRedakteRutbe} style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                  <div className="map-form-group">
                                    <label>Vəzifə</label>
                                    <input type="text" placeholder="Vəzifə" value={redakteVezife} onChange={(e) => setRedakteVezife(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: 8 }}>
                                  <button className="map-btn-primary map-btn-sm" onClick={() => handleRedakteUser(u.login)}>Yadda saxla</button>
                                  <button className="map-btn-cancel map-btn-sm" onClick={() => setRedakteUserId(null)}>Ləğv et</button>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="map-item-actions">
                            <button className="map-btn-icon" onClick={() => { setRedakteUserId(u.login); setRedakteAdSoyad(u.adSoyad); setRedakteAtaAdi(u.ataAdi || ""); setRedakteRutbe(u.rutbe || ""); setRedakteVezife(u.vezife || ""); setParolDeyisenLogin(null); }} title="Redaktə et"><FaPencilAlt /></button>
                            <button className="map-btn-delete" onClick={() => handleDeleteUser(u.login)}><FaTrash /></button>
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
          <div className="map-page">
            <h2 className="map-page-title">Performans</h2>
            <PerformansPanel users={users} currentUser={currentUser} />
          </div>
        )}

        {activePage === "elanlar" && (
          <div className="map-page">
            <h2 className="map-page-title">Elanlar</h2>
            <ElanPanel users={users} currentUser={currentUser} />
          </div>
        )}
      </div>
    </div>
  );
}

export default MuessiseAdminPanel;
