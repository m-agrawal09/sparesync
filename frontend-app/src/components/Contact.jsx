import React from "react";
import "../styles/Contact.css";
import Layout from "./Layout";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/Contact";

export default function Contact() {
  const { language } = useLanguage();

  

  const t = texts[language];

  return (
    <Layout logoSrc="/SpareSync%20Industrial%20Inventory%20Logo.png">
    <div className="contact-container">
      <h1 className="contact-title">{t.contactUs}</h1>
      <p className="contact-subtitle">{t.queries}</p>

      <div className="contact-box">
        <p className="contact-info">
          {t.phone}{" "}
          <a className="contact-link" href="tel:+911234567890">
            +91 12345 67890
          </a>
        </p>
        <p className="contact-info">
          {t.email}{" "}
          <a className="contact-link" href="mailto:sparesync@gmail.com">
            sparesync@gmail.com
          </a>
        </p>
      </div>
    </div>
    </Layout>
  );
}
