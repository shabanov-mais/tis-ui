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
import type { Bolme, User } from "../../services/dataService";
import {
  bolmelerAPI, usersAPI, authAPI,
  muessiselerAPI, mapMuessiseDto,
  mapBolmeDto, mapUserDto, getRoleDisplayName,
} from "../../services/api";
import "./BolmeAdminPanel.css";
import StatsCards from "../shared/StatsCards";
import PerformansPanel from "../shared/PerformansPanel";
import ElanPanel from "../shared/ElanPanel";
import { addLog } from "../shared/logHelper";
import RankSelect from "../shared/RankSelect";

interface Props {
  currentUser: User;
  onLogout: () => void;
  onGoToDashboard: () => void;
}

const generateLoginParol = (adSoyad: string) => {
  const hisseler = adSoyad.trim().split(' ');
  if (hisseler.length < 2) return { login: '', parol: '' };
  const ad = hisseler[0];
  const soyad = hisseler[1];
  const login = (ad.charAt(0) + '.' + soyad)
    .toLowerCase()
    .replace(/ə/g, 'e').replace(/ş/g, 's').replace(/ç/g, 'c')
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o')
    .replace(/ı/g, 'i').replace(/İ/g, 'i').replace(/Ə/g, 'e')
    .replace(/Ş/g, 's').replace(/Ç/g, 'c').replace(/Ğ/g, 'g')
    .replace(/Ü/g, 'u').replace(/Ö/g, 'o');
  const parol = soyad.charAt(0).toUpperCase() + soyad.slice(1).toLowerCase() + '123';
  return { login, parol };
};

function BolmeAdminPanel({ currentUser, onLogout, onGoToDashboard }: Props) {
  type PageType = "users" | "performans" | "elanlar";
  const [activePage, setActivePage] = useState<PageType>("users");
  const [bolme, setBolme] = useState<Bolme | null>(null);
  const [companyLogo, setCompanyLogo] = useState<string | undefined>(undefined);
  const [users, setUsers] = useState<User[]>([]);

  // İstifadəçi formu
  const [newUserLogin, setNewUserLogin] = useState("");
  const [newUserParol, setNewUserParol] = useState("");
  const [newUserAdSoyad, setNewUserAdSoyad] = useState("");
  const [newUserAtaAdi, setNewUserAtaAdi] = useState("");
  const [newUserRutbe, setNewUserRutbe] = useState("");
  const [newUserVezife, setNewUserVezife] = useState("");

  const [xeta, setXeta] = useState("");
  const [ugurlu, setUgurlu] = useState("");

  // Parol göstərmə/gizlətmə
  const [gorunenParollar, setGorunenParollar] = useState<string[]>([]);

  // Parol dəyişdirmə
  const [parolDeyisenLogin, setParolDeyisenLogin] = useState<string | null>(null);
  const [yeniParol, setYeniParol] = useState("");
  const [yeniParolTekrar, setYeniParolTekrar] = useState("");

  // Redaktə
  const [redakteUserId, setRedakteUserId] = useState<string | null>(null);
  const [redakteAdSoyad, setRedakteAdSoyad] = useState("");
  const [redakteRutbe, setRedakteRutbe] = useState("");
  const [redakteVezife, setRedakteVezife] = useState("");
  const [redakteAtaAdi, setRedakteAtaAdi] = useState("");

  // Bölmə adı dəyişdirmə
  const [bolmeAdDeyis, setBolmeAdDeyis] = useState(false);
  const [yeniBolmeAd, setYeniBolmeAd] = useState("");

  const loadData = async () => {
    const bolmeId = currentUser.bolmeId;
    const companyId = currentUser.companyId;

    try {
      const uData = await usersAPI.getAll();
      const allUsers = (uData || []).map(mapUserDto) as User[];
      setUsers(bolmeId ? allUsers.filter(u => u.bolmeId === bolmeId) : allUsers);
    } catch { /* ignore */ }

    if (bolmeId) {
      try {
        const bData = await bolmelerAPI.getAll(companyId);
        const found = (bData || []).map(mapBolmeDto).find((b: any) => b.id === bolmeId);
        if (found) setBolme(found as Bolme);
        else setBolme({ id: bolmeId, ad: currentUser.adSoyad + ' bölməsi', companyId: companyId || '', adminLogin: currentUser.login });
      } catch { setBolme({ id: bolmeId, ad: 'Bölmə', companyId: companyId || '', adminLogin: currentUser.login }); }
    }

    if (companyId) {
      try {
        const mData = await muessiselerAPI.getAll();
        const found = (mData || []).map(mapMuessiseDto).find((m: any) => m.id === companyId);
        if (found?.logo) setCompanyLogo(found.logo);
      } catch { /* ignore */ }
    }
  };

  useEffect(() => { loadData(); }, [currentUser.login]);

  const showUgurlu = (msg: string) => {
    setUgurlu(msg);
    setXeta("");
    setTimeout(() => setUgurlu(""), 3000);
  };

  // İSTİFADƏÇİ YARAT
  const handleAddUser = async () => {
    if (!bolme) return;
    if (!newUserLogin.trim() || !newUserParol.trim() || !newUserAdSoyad.trim()) {
      setXeta("Bütün məcburi sahələri doldurun"); return;
    }
    if (users.find((u: any) => u.login === newUserLogin.trim())) {
      setXeta("Bu login artıq istifadə olunub"); return;
    }
    try {
      await authAPI.register({
        FullName: newUserAdSoyad.trim(),
        Username: newUserLogin.trim(),
        Password: newUserParol.trim(),
        Role: "İşçi",
        AtaAdi: newUserAtaAdi.trim(),
        Rutbe: newUserRutbe,
        Vezife: newUserVezife.trim(),
        MuessiseId: bolme.companyId || null,
        BolmeId: bolme.id,
      });
      setNewUserLogin(""); setNewUserParol(""); setNewUserAdSoyad(""); setNewUserAtaAdi(""); setNewUserRutbe(""); setNewUserVezife(""); setXeta("");
      addLog('istifadeci_yarat', currentUser.adSoyad, currentUser.login, `"${newUserAdSoyad}" istifadəçisini yaratdı`);
      showUgurlu("İstifadəçi uğurla yaradıldı");
      await loadData();
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  // İSTİFADƏÇİ SİL
  const handleDeleteUser = async (login: string) => {
    const silinən = users.find(u => u.login === login);
    if (!silinən?.id) return;
    try {
      await usersAPI.delete(silinən.id);
      addLog('istifadeci_sil', currentUser.adSoyad, currentUser.login, `"${silinən.adSoyad}" istifadəçisini sildi`);
      showUgurlu("İstifadəçi silindi");
      await loadData();
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  // PAROL GÖSTƏR/GİZLƏT
  const toggleParol = (login: string) => {
    setGorunenParollar((prev) =>
      prev.includes(login) ? prev.filter((l) => l !== login) : [...prev, login]
    );
  };

  // PAROLU DƏYİŞDİR
  const handleChangeParol = async (login: string) => {
    if (!yeniParol.trim()) { setXeta("Yeni parolu daxil edin"); return; }
    if (yeniParol !== yeniParolTekrar) { setXeta("Parollar uyğun gəlmir"); return; }
    const user = users.find(u => u.login === login);
    if (!user?.id) { setXeta("İstifadəçi tapılmadı"); return; }
    try {
      await usersAPI.update(user.id, { FullName: user.adSoyad, Role: user.rol, NewPassword: yeniParol.trim() });
      setParolDeyisenLogin(null); setYeniParol(""); setYeniParolTekrar(""); setXeta("");
      showUgurlu("Parol uğurla dəyişdirildi");
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  // BÖLMƏ ADINI DƏYİŞDİR
  const handleChangeBolmeAd = async () => {
    if (!yeniBolmeAd.trim() || !bolme) return;
    try {
      await bolmelerAPI.update(bolme.id, { Ad: yeniBolmeAd.trim() });
      showUgurlu("Bölmə adı dəyişdirildi");
      setBolmeAdDeyis(false);
      setYeniBolmeAd("");
      await loadData();
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  // İŞÇİ REDAKTƏ ET
  const handleRedakteUser = async (login: string) => {
    const user = users.find(u => u.login === login);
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
    } catch (err: any) { setXeta(err.message || "Xəta baş verdi"); }
  };

  if (!bolme) {
    return (
      <div className="bap-container">
        <p style={{ color: "#ff6b6b", padding: 20 }}>Bölmə məlumatları yüklənir...</p>
      </div>
    );
  }

  return (
    <div className="bap-container">
      {/* SIDEBAR */}
      <div className="bap-sidebar">
        {companyLogo
          ? <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '8px 0' }}>
              <img src={companyLogo} alt="logo" style={{ maxHeight: 56, maxWidth: 130, objectFit: 'contain' }} />
            </div>
          : <div className="bap-logo">TİS</div>
        }
        <div className="bap-bolme-name">{bolme.ad}</div>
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
              {bolmeAdDeyis ? (
                <>
                  <input
                    type="text"
                    value={yeniBolmeAd}
                    onChange={(e) => setYeniBolmeAd(e.target.value)}
                    placeholder="Yeni bölmə adı"
                    className="bap-inline-input"
                  />
                  <button className="bap-btn-primary bap-btn-sm" onClick={handleChangeBolmeAd}>Saxla</button>
                  <button className="bap-btn-cancel bap-btn-sm" onClick={() => { setBolmeAdDeyis(false); setYeniBolmeAd(""); }}>Ləğv et</button>
                </>
              ) : (
                <>
                  <h2 className="bap-page-title" style={{ margin: 0 }}>İşçilər - {bolme.ad}</h2>
                  <button className="bap-btn-icon" onClick={() => { setBolmeAdDeyis(true); setYeniBolmeAd(bolme.ad); }} title="Bölmə adını dəyiş">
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
                    value={newUserAdSoyad}
                    onChange={(e) => {
                      setNewUserAdSoyad(e.target.value);
                      const { login, parol } = generateLoginParol(e.target.value);
                      if (login) { setNewUserLogin(login); setNewUserParol(parol); }
                    }}
                    placeholder="Ad Soyad"
                  />
                </div>
                <div className="bap-form-group">
                  <label>Ata adı</label>
                  <input type="text" value={newUserAtaAdi} onChange={(e) => setNewUserAtaAdi(e.target.value)} placeholder="Ata adı" />
                </div>
                <div className="bap-form-group">
                  <label>Rütbə</label>
                  <RankSelect value={newUserRutbe} onChange={setNewUserRutbe} />
                </div>
                <div className="bap-form-group">
                  <label>Vəzifə</label>
                  <input type="text" value={newUserVezife} onChange={(e) => setNewUserVezife(e.target.value)} placeholder="Vəzifə" />
                </div>
                <div className="bap-form-group">
                  <label>Login *</label>
                  <input type="text" value={newUserLogin} onChange={(e) => setNewUserLogin(e.target.value)} placeholder="Login (avtomatik)" />
                </div>
                <div className="bap-form-group">
                  <label>Parol *</label>
                  <input type="text" value={newUserParol} onChange={(e) => setNewUserParol(e.target.value)} placeholder="Parol (avtomatik)" />
                </div>
              </div>
              {xeta && <p className="bap-xeta">{xeta}</p>}
              {ugurlu && <p className="bap-ugurlu">{ugurlu}</p>}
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
                        {u.adSoyad}
                        {u.rutbe && <span style={{ fontSize: '11px', color: 'var(--accent)', marginLeft: 6 }}>• {u.rutbe}</span>}
                      </span>
                      <span className="bap-list-item-meta">
                        {u.login} • {getRoleDisplayName(u.rol)}
                        {u.ataAdi && ` • Ata adı: ${u.ataAdi}`}
                        {u.vezife && ` • ${u.vezife}`}
                      </span>
                      <span className="bap-list-item-parol">
                        🔑 Parol:{" "}
                        <span className="parol-text">{gorunenParollar.includes(u.login) ? u.parol : "••••••••"}</span>
                        <button className="bap-btn-icon" onClick={() => toggleParol(u.login)} title={gorunenParollar.includes(u.login) ? "Gizlət" : "Göstər"}>
                          {gorunenParollar.includes(u.login) ? <FaEyeSlash /> : <FaEye />}
                        </button>
                        <button className="bap-btn-icon" onClick={() => { setParolDeyisenLogin(u.login); setYeniParol(""); setYeniParolTekrar(""); setRedakteUserId(null); }} title="Parolu dəyişdir">
                          <FaKey />
                        </button>
                      </span>

                      {/* PAROL DƏYİŞDİR */}
                      {parolDeyisenLogin === u.login && (
                        <div style={{ marginTop: 8, padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-primary)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            <div className="bap-form-group">
                              <label>Yeni parol</label>
                              <input type="password" placeholder="Yeni parol" value={yeniParol} onChange={(e) => setYeniParol(e.target.value)} autoFocus style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                            <div className="bap-form-group">
                              <label>Parolu təkrarla</label>
                              <input type="password" placeholder="Parolu təkrarla" value={yeniParolTekrar} onChange={(e) => setYeniParolTekrar(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button className="bap-btn-primary bap-btn-sm" onClick={() => handleChangeParol(u.login)}>Təsdiqlə</button>
                            <button className="bap-btn-cancel bap-btn-sm" onClick={() => { setParolDeyisenLogin(null); setYeniParol(""); setYeniParolTekrar(""); setXeta(""); }}>Ləğv et</button>
                          </div>
                        </div>
                      )}

                      {/* REDAKTƏ */}
                      {redakteUserId === u.login && (
                        <div style={{ marginTop: 8, padding: '10px 12px', background: 'var(--bg-primary)', border: '1px solid var(--border-primary)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            <div className="bap-form-group">
                              <label>Ad Soyad</label>
                              <input type="text" placeholder="Ad Soyad" value={redakteAdSoyad} onChange={(e) => setRedakteAdSoyad(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                            <div className="bap-form-group">
                              <label>Ata adı</label>
                              <input type="text" placeholder="Ata adı" value={redakteAtaAdi} onChange={(e) => setRedakteAtaAdi(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                            <div className="bap-form-group">
                              <label>Rütbə</label>
                              <RankSelect value={redakteRutbe} onChange={setRedakteRutbe} style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                            <div className="bap-form-group">
                              <label>Vəzifə</label>
                              <input type="text" placeholder="Vəzifə" value={redakteVezife} onChange={(e) => setRedakteVezife(e.target.value)} style={{ padding: '6px 10px', fontSize: 12 }} />
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button className="bap-btn-primary bap-btn-sm" onClick={() => handleRedakteUser(u.login)}>Yadda saxla</button>
                            <button className="bap-btn-cancel bap-btn-sm" onClick={() => setRedakteUserId(null)}>Ləğv et</button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="bap-btn-icon"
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
            <PerformansPanel users={users} currentUser={currentUser} />
          </div>
        )}

        {/* ELANLAR */}
        {activePage === "elanlar" && (
          <div className="bap-page">
            <h2 className="bap-page-title">Elanlar</h2>
            <ElanPanel users={users} currentUser={currentUser} />
          </div>
        )}
      </div>
    </div>
  );
}

export default BolmeAdminPanel;
