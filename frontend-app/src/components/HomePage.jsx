import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Layout from "./Layout";
import "../styles/HomePage.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/HomePage";

export default function HomePage() {
  const { language } = useLanguage();
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    if (typeof localStorage === "undefined") return false;
    return (
      localStorage.getItem("userAuth") === "true" ||
      Boolean(localStorage.getItem("token"))
    );
  });

  useEffect(() => {
    const syncAuth = () => {
      setIsLoggedIn(
        localStorage.getItem("userAuth") === "true" ||
          Boolean(localStorage.getItem("token"))
      );
    };
    window.addEventListener("storage", syncAuth);
    window.addEventListener("sparesync-auth-changed", syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("sparesync-auth-changed", syncAuth);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("userAuth");
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    setIsLoggedIn(false);
    window.dispatchEvent(new Event("sparesync-auth-changed"));
  };

  const t = texts[language];

  return (
    <Layout logoSrc="/SpareSync%20Industrial%20Inventory%20Logo.png">
      <div className="home-container">
        <div className="home-image-container">
          <img
            src="/SpareSync%20Industrial%20Inventory%20Logo.png"
            alt="SpareSync Logo"
            className="home-image"
          />
        </div>
        <h1 className="home-title">{t.welcome}</h1>
        <p className="home-subtitle">{t.subtitle}</p>
        <div className="home-actions-row">
          <Link to="/auth">
            <button type="button" className="home-btn">
              {isLoggedIn ? "Go to Dashboard" : t.loginRegister}
            </button>
          </Link>
          {isLoggedIn && (
            <button
              type="button"
              className="home-btn-secondary"
              onClick={handleLogout}
            >
              Logout
            </button>
          )}
        </div>
      </div>
    </Layout>
  );
}
