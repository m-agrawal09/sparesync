import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";  // ✅ 1. 
import axios from "axios";
import HostDashboard from "./HostDashboard";
import UserDashboard from "./UserDashboard";
import Layout from "./Layout";
import { jwtDecode } from "jwt-decode";
import "../styles/global.css"; 
import "../styles/AuthPage.css"; 
import { useLanguage } from "./LanguageContext"; 
import texts from "../translations/AuthPage";

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5001");
const backendURL = `${API_BASE_URL}/api/auth`;

export default function AuthPage() {
  const navigate = useNavigate();
  const { language } = useLanguage(); 
  const t = texts[language] || texts["en"];
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
    phone: "",
    aadhar: "",
  });
  const [message, setMessage] = useState("");
  const [dashboardRole, setDashboardRole] = useState("");
  const [userName, setUserName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const userAuth = localStorage.getItem("userAuth");
    const token = localStorage.getItem("token");
    if (userAuth === "true" && token) {
      try {
        const decoded = jwtDecode(token);
        setDashboardRole(decoded.role || "user");
        setUserName(decoded.name || "User");
      } catch (err) {
        localStorage.clear();
        window.dispatchEvent(new Event("sparesync-auth-changed"));
      }
    }
  }, []);



  const toggleView = () => {
    setMessage("");
    setFormData({
      name: "",
      email: "",
      password: "",
      role: "user",
      phone: "",
      aadhar: "",
    });
    setIsRegister(!isRegister);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const res = await axios.post(`${backendURL}/register`, formData);
      setMessage(res.data.message);
      if (res.data.token) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("userAuth", "true");
        try {
          const decoded = jwtDecode(res.data.token);
          const regUserId = decoded.userId || decoded.id || decoded._id;
          if (regUserId) {
            localStorage.setItem("userId", regUserId);
          }
        } catch (_err) {
          // ignore decode fallback
        }
        window.dispatchEvent(new Event("sparesync-auth-changed"));
      } else {
        localStorage.setItem("userAuth", "false");
      }
      setDashboardRole(formData.role);
      setUserName(formData.name);
    } catch (err) {
      setMessage(err.response?.data.error || t.registerError);
    } finally {
      setLoading(false);
    }
  };

// // Simulate API delay
// setTimeout(() => {
//   if (password === ADMIN_PASSWORD) {
//     localStorage.setItem("adminAuth", "true");
//     navigate("/admin");
//   } else {
//     setError("❌ Incorrect password");
//     setPassword("");
//   }
//   setLoading(false);
// }, 800);
  
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setLoading(true);
    setMessage("");
    try {
      const res = await axios.post(`${backendURL}/login`, {
        email: formData.email,
        password: formData.password,
      });
      
      const decoded = jwtDecode(res.data.token);
      const userId = decoded.userId || decoded.id || decoded._id; 
      if (userId) {
        localStorage.setItem("userId", userId);
        localStorage.setItem("userAuth", "true");
        localStorage.setItem("token", res.data.token);
        window.dispatchEvent(new Event("sparesync-auth-changed"));

        setMessage(`${res.data.message}, ${t.welcome} ${res.data.name}!`);
        setDashboardRole(decoded.role || res.data.role || "user");
        setUserName(res.data.name || decoded.name);
      } else {
        console.warn("User ID not found in token");
      }
      
    } 
    catch (err) {
      console.error("Login error:", err);
      setMessage(err.response?.data.error || t.loginError);
    } finally {
      setLoading(false);
    }
  };

  // ✅ 8. DASHBOARD RENDERING (moved up)
  if (dashboardRole === "host") {
    return (
      <Layout logoSrc="/SpareSync%20Industrial%20Inventory%20Logo.png">
        <HostDashboard userName={userName} />
      </Layout>
    );
  }
  
  if (dashboardRole === "user") {
    return (
      <Layout logoSrc="/SpareSync%20Industrial%20Inventory%20Logo.png">
        <UserDashboard userName={userName} />
      </Layout>
    );
  }

  

  return (
    <Layout logoSrc="/SpareSync%20Industrial%20Inventory%20Logo.png">
      <div className="auth-container">
        <div className="auth-card">
          <h1 className="auth-title">{isRegister ? t.register : t.login}</h1>
          
          <form onSubmit={isRegister ? handleRegister : handleLogin} className="auth-form">
            {isRegister && (
              <>
                <input
                  type="text"
                  name="name"
                  placeholder={t.name}
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="auth-input"
                  disabled={loading}
                />
                <input
                  type="tel"
                  name="phone"
                  placeholder={t.phone}
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  className="auth-input"
                  disabled={loading}
                />
                <input
                  type="text"
                  name="aadhar"
                  placeholder={t.aadhar}
                  value={formData.aadhar}
                  onChange={handleChange}
                  required
                  className="auth-input"
                  disabled={loading}
                />
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="auth-select"
                  disabled={loading}
                >
                  <option value="user">{t.roleUser}</option>
                  <option value="host">{t.roleHost}</option>
                </select>
              </>
            )}

            <input
              type="email"
              name="email"
              placeholder={t.email}
              value={formData.email}
              onChange={handleChange}
              required
              className="auth-input"
              disabled={loading}
            />
            
            <input
              type="password"
              name="password"
              placeholder={t.password}
              value={formData.password}
              onChange={handleChange}
              required
              className="auth-input"
              disabled={loading}
            />

            <button 
              type="submit" 
              className="auth-btn"
              disabled={loading}
            >
              {loading ? t.loading : (isRegister ? t.register : t.login)}
            </button>
          </form>

          <p className="toggle-text">
            {isRegister ? t.alreadyAccount : t.dontHaveAccount}{" "}
            <button onClick={toggleView} className="toggle-btn" disabled={loading}>
              {isRegister ? t.toggleToLogin : t.toggleToRegister}
            </button>
          </p>

          {message && (
            <p className={`auth-message ${message.toLowerCase().includes("failed") || message.toLowerCase().includes("error") ? "error" : "success" }`}>
              {message}
            </p>
          )}
        </div>
      </div>
    </Layout>
  );
}
