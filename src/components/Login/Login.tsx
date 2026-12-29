import { useState } from "react";
import {
  FaUser,
  FaLock,
  FaEye,
  FaEyeSlash,
} from "react-icons/fa";
import { authAPI, setToken, setRefreshToken, mapUserDto, getRoleDisplayName } from "../../services/api";
import { addLog } from "../shared/logHelper";
import "./Login.css";
import ThemeToggle from "../shared/ThemeToggle";
import type { User } from "../../services/dataService";

interface LoginProps {
  onLogin: (user: User) => void;
}

function Login({ onLogin }: LoginProps) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!login.trim() || !password.trim()) {
      setError("İstifadəçi adı və şifrəni daxil edin");
      return;
    }

    setLoading(true);

    try {
      const data = await authAPI.login(login, password);

      setToken(data.token);
      if (data.refreshToken) setRefreshToken(data.refreshToken);

      const raw = mapUserDto(data.user || data);

      const user: User = {
        ...raw,
        login: raw.login || login,
      };

      addLog(
        "login",
        user.fullName,
        user.login,
        `${user.fullName} (${getRoleDisplayName(user.role)}) sistemə daxil oldu`,
      );

      onLogin(user);
    } catch (err: any) {
      setError(err.message || "İstifadəçi adı və ya şifrə yanlışdır");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleLogin();
    }
  };

  return (
    <div className="login-page">

      {/* =====================================================
          THEME TOGGLE
          ===================================================== */}
      <div className="login-theme-toggle">
        <ThemeToggle />
      </div>

      {/* =====================================================
          MAIN CARD
          ===================================================== */}
      <div className="login-card">

        {/* ===================================================
            LOGIN FORM
            =================================================== */}
        <div className="login-form-side">

          <div className="login-form-container">

            {/* =================================================
                HEADER
                ================================================= */}
            <div className="login-header">

              <div className="login-brand">TİS</div>

              <h1>Hesabınıza daxil olun</h1>

              <p>
                Yeni bir gün başlayır, formalaşdırmaq sizin əlinizdədir.
              </p>

            </div>

            {/* =================================================
                FORM
                ================================================= */}
            <div className="login-form">

              {/* USERNAME */}
              <div className="input-group">

                <label>İstifadəçi adı</label>

                <div className="input-wrapper">

                  <FaUser className="input-icon" />

                  <input
                    type="text"
                    value={login}
                    onChange={(e) => {
                      setLogin(e.target.value);
                      setError("");
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="İstifadəçi adı daxil edin"
                    autoComplete="username"
                  />

                </div>
              </div>

              {/* PASSWORD */}
              <div className="input-group">

                <label>Şifrə</label>

                <div className="input-wrapper">

                  <FaLock className="input-icon" />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />

                  <button
                    type="button"
                    className="toggle-parol"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>

                </div>
              </div>

              {/* OPTIONS */}
              <div className="login-options">

                <label className="checkbox-label">

                  <input
                    type="checkbox"
                    defaultChecked
                  />

                  <span>Məni yadda saxla</span>

                </label>

              </div>

              {/* ERROR */}
              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              {/* LOGIN BUTTON */}
              <button
                className={`login-btn ${loading ? "loading" : ""}`}
                onClick={handleLogin}
                disabled={loading}
              >
                {loading ? (
                  <span className="btn-loader"></span>
                ) : (
                  "Daxil ol"
                )}
              </button>

            </div>
          </div>

          {/* FOOTER */}
          <div className="login-footer">
            © {new Date().getFullYear()} TİS
          </div>

        </div>
      </div>
    </div>
  );
}

export default Login;
