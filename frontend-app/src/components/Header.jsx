import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "./LanguageContext";
import "../styles/Header.css";
import LanguageSelector from "./LanguageSelector";
import texts from "../translations/Header";

const Header = () => {
  const { language } = useLanguage();
  const t = texts[language] || texts["en"];

  const readIsLoggedIn = () => {
    if (typeof localStorage === "undefined") return false;
    return (
      localStorage.getItem("userAuth") === "true" ||
      Boolean(localStorage.getItem("token"))
    );
  };

  const [isLoggedIn, setIsLoggedIn] = useState(readIsLoggedIn);
  const location = useLocation();

  useEffect(() => {
    const syncAuth = () => setIsLoggedIn(readIsLoggedIn());
    syncAuth();
    window.addEventListener("storage", syncAuth);
    window.addEventListener("sparesync-auth-changed", syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("sparesync-auth-changed", syncAuth);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", "light");
    }
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem("sparesync_theme");
    }
  }, []);

  const handleUserLogout = () => {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem("userAuth");
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
    }
    setIsLoggedIn(false);
    window.dispatchEvent(new Event("sparesync-auth-changed"));
    window.location.href = "/";
  };

  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="header-left">
          <img
            src="/SpareSync%20icon.png"
            alt="SpareSync Logo"
            className="header-logo"
          />
          <h1>{t.title}</h1>
        </div>

        <nav className="header-right" aria-label="Primary Navigation">
          <button
            type="button"
            className="header-nav-btn"
            onClick={() => (window.location.href = "/")}
          >
            {t.home}
          </button>
          <button
            type="button"
            className="header-nav-btn"
            onClick={() => (window.location.href = "/analysis")}
          >
            {t.analysis}
          </button>
          <button
            type="button"
            className="header-nav-btn"
            onClick={() => (window.location.href = "/support")}
          >
            {t.support}
          </button>

          {/* Separate Language Control */}
          <div className="header-lang-split">
            <LanguageSelector />
          </div>

          {isLoggedIn && (
            <button
              type="button"
              onClick={handleUserLogout}
              className="header-nav-btn user-logout-btn"
            >
              {t.logout}
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
