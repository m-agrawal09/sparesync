import React, { useState } from "react";
import "../styles/Support.css";
import Layout from "./Layout";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/support";

const Support = () => {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;
  const [status, setStatus] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(t.sendingStatus);
    const form = e.target;

    try {
      const res = await fetch("https://getform.io/f/bdrdldlb", {
        method: "POST",
        body: new FormData(form),
      });

      if (res.ok) {
        setStatus(t.successStatus);
        form.reset();
      } else {
        throw new Error("Error");
      }
    } catch {
      setStatus(t.errorStatus);
    }
  };

  return (
    <Layout logoSrc="/SpareSync%20Industrial%20Inventory%20Logo.png">
    <div className="support-page">
      <div className="support-container">
        <h2 className="support-title">{t.title}</h2>
        <form className="support-form" onSubmit={handleSubmit}>
          <input type="text" name="name" placeholder={t.namePlaceholder} required />
          <input type="email" name="email" placeholder={t.emailPlaceholder} required />
          <textarea name="message" rows="5" placeholder={t.messagePlaceholder} required></textarea>
          <button type="submit">{t.sendButton}</button>
        </form>
        {status && <p className="support-status">{status}</p>}
      </div>
    </div>
    </Layout>
  );
};

export default Support;