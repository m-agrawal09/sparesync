import React from "react";
import { Link } from "react-router-dom";
import Layout from "./Layout";
import "../styles/HomePage.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/HomePage";

export default function HomePage() {
  const { language } = useLanguage();


  const t = texts[language];

  return (
    <Layout logoSrc="/images/logo.png">
    <div className="home-container">
      <div className="home-image-container">
        <img src="/Logo.png" alt="Center" className="home-image" />
      </div>
      <h1 className="home-title">{t.welcome}</h1>
      <p className="home-subtitle">{t.subtitle}</p>
      <Link to="/auth">
        <button className="home-btn">{t.loginRegister}</button>
      </Link>
    </div>
    </Layout>
  );
}
