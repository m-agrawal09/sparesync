import React from "react";
import { useLanguage } from "./LanguageContext";

const languages = [
    { code: "en", label: "English" },
    { code: "hi", label: "हिन्दी" },
    { code: "or", label: "ଓଡ଼ିଆ" },
    { code: "pa", label: "ਪੰਜਾਬੀ" }, // Punjabi
    { code: "gu", label: "ગુજરાતી" }, // Gujarati
    { code: "mr", label: "मराठी" }, // Marathi
    { code: "ta", label: "தமிழ்" }, // Tamil
    { code: "te", label: "తెలుగు" }, // Telugu
    { code: "bn", label: "বাংলা" }, // Bengali
    { code: "ur", label: "اردو" }, // Urdu
    { code: "kn", label: "ಕನ್ನಡ" }, // Kannada
    { code: "ml", label: "മലയാളം" }, // Malayalam
  ];
  

export default function LanguageSelector() {
  const { language, setLanguage } = useLanguage();

  return (
    <select
      id="language-selector"
      name="language"
      aria-label="Select Language"
      className="lang-switcher"
      value={language}
      onChange={(e) => setLanguage(e.target.value)}
    >
      {languages.map(({ code, label }) => (
        <option key={code} value={code}>
          {label}
        </option>
      ))}
    </select>
  );
}
