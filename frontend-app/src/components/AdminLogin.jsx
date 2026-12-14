import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/AdminLogin.css";

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Default admin password (change in production!)
  const ADMIN_PASSWORD = process.env.REACT_APP_ADMIN_PASSWORD;


  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Simulate API delay
    setTimeout(() => {
      if (password === ADMIN_PASSWORD) {
        localStorage.setItem("adminAuth", "true");
        navigate("/admin");
      } else {
        setError("❌ Incorrect password");
        setPassword("");
      }
      setLoading(false);
    }, 800);
  };

  // Auto-redirect if already authenticated
  useEffect(() => {
    if (localStorage.getItem("adminAuth") === "true") {
      navigate("/admin");
    }
  }, [navigate]);

  return (
    <div className="admin-login-container">
      <div className="admin-login-card">
        <div className="login-header">
          <div className="shield-icon">🔒</div>
          <h1>Admin Access Required</h1>
          <p>Enter admin password to access dashboard</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="password-input-group">
            <label htmlFor="admin-password"></label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="password-input"
              disabled={loading}
              autoFocus
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button 
            type="submit" 
            className="login-btn"
            disabled={loading || !password}
          >
            {loading ? "🔄 Authenticating..." : "🚀 Enter Admin Panel"}
          </button>
        </form>
      </div>
    </div>
  );
}
