import React, { useState , useEffect} from "react";
import { useLanguage } from "./LanguageContext";
import { useFontSize } from "./FontSizeContext"
import "../styles/Header.css";
import LanguageSelector from "./LanguageSelector";
import texts from "../translations/Header";

const Header = ({ logoSrc }) => {
  const { fontSize, setFontSize } = useFontSize();
  const { language } = useLanguage();
  const t = texts[language] || texts["en"];
  const changeFontSize = (size) => setFontSize(size);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  useEffect(() => {
    const userAuth = localStorage.getItem("userAuth");
    setIsLoggedIn(userAuth === "true");
  });
  

  return (
    
    <header className="app-header">
      <div className="header-left">
        <img
          src="/SpareSync%20Industrial%20Inventory%20Logo.png"
          alt="Logo"
          className="header-logo"
        />
        <h1 style={{ fontSize: `${Math.max(1, fontSize / 16) * 1.1}rem` }}>{t.title}</h1>
      </div>

      <div className="header-right">
        {isLoggedIn && (
        <button onClick={() => (window.location.href = "/auth")}>{t.home}</button>
        )}
        {!isLoggedIn && (
        <button onClick={() => (window.location.href = "/")}>{t.home}</button>
        )}
        <button onClick={() => (window.location.href = "/contact")}>
          {t.contact}
        </button>
        <button onClick={() => (window.location.href = "/support")}>{t.support}</button>
        
        <button onClick={() => (window.location.href = "/analysis")}>{t.analysis}</button>

        <div className="font-controls">
          <button onClick={() => changeFontSize(Math.min(24, fontSize + 2))}>A+</button>
          <button onClick={() => changeFontSize(16)}>A</button>
          <button onClick={() => changeFontSize(Math.max(12, fontSize - 2))}>A-</button>
        </div>

        <LanguageSelector />
        {isLoggedIn && (
          <button 
            onClick={() => {
              localStorage.removeItem("userAuth");  // Fixed: was commented
              localStorage.removeItem("token");
              localStorage.removeItem("userId");
              setIsLoggedIn(false);
              window.location.href = "/";
            }}
            className="user-logout-btn"
          >
            {t.logout}
          </button>
        )}
        
      </div>
    </header>
  );
};

export default Header;
