import { useState } from "react";
import {
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaUserPlus,
} from "react-icons/fa";
import { authAPI, setToken, mapUserDto, getRoleDisplayName } from "../../services/api";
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
      setError("Login və parolu daxil edin");
      return;
    }

    setLoading(true);

    try {
      const data = await authAPI.login(login, password);

      setToken(data.token);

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
      setError(err.message || "Login və ya parol yanlışdır");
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
            SOL TƏRƏF — VİZUAL
            =================================================== */}
        <div className="login-visual">

          {/* =================================================
              LOGO — SOL PANELİN TAM MƏRKƏZİ
              ================================================= */}
          <div className="login-logo-center">
            <img
  src="/defense.png"
  alt="TİS Logo"
  className="login-logo"
/>
          </div>

          {/* =================================================
              SOL AŞAĞI ŞÜAR
              ================================================= */}
          {/* <div className="login-visual-content">
            <h2>
              Plan better.
              <br />
              Work smarter.
              <br />
              Get more done.
            </h2>
          </div> */}
        </div>

        {/* ===================================================
            SAĞ TƏRƏF — LOGIN FORM
            =================================================== */}
        <div className="login-form-side">

          <div className="login-form-container">

            {/* =================================================
                HEADER
                ================================================= */}
            <div className="login-header">

              <div className="login-icon-box">
                <FaUserPlus />
              </div>

              <h1>Hesabınıza daxil olun</h1>

              <p>
                Yeni bir gün başlayır, formalaşdırmaq sizin əlinizdədir.
              </p>

            </div>

            {/* =================================================
                FORM
                ================================================= */}
            <div className="login-form">

              {/* LOGIN / EMAIL */}
              <div className="input-group">

                <label>Login / E-poçt</label>

                <div className="input-wrapper">

                  <FaEnvelope className="input-icon" />

                  <input
                    type="text"
                    value={login}
                    onChange={(e) => {
                      setLogin(e.target.value);
                      setError("");
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Login daxil edin"
                    autoComplete="username"
                  />

                </div>
              </div>

              {/* PASSWORD */}
              <div className="input-group">

                <label>Parol</label>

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
