/**
 * Student Self-Registration Page for UniGo.
 * Collects student enrollment details, university roll number, residence type (Day Scholar vs Hostelite),
 * and validates inputs before dispatching registration payloads to the FastAPI backend.
 * Styled in the warm orange, white, and peach theme with a low-opacity background logo watermark.
 */

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle, ArrowRight } from "lucide-react";
import API from "../api/client";
import UniGoLogo from "../components/UniGoLogo";

export const Register = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    reg_no: "",
    full_name: "",
    email: "",
    password: "",
    student_type: "day_scholar",
    phone: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await API.post("/auth/register", {
        ...formData,
        reg_no: formData.reg_no.trim().toUpperCase(),
        email: formData.email.trim().toLowerCase(),
      });

      setSuccess("Account registered successfully! Redirecting to login...");
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        // Pydantic validation error array
        setError(detail[0]?.msg || "Validation error in registration form");
      } else {
        setError(detail || "Registration failed. Please check your details.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#faf8f5",
        padding: "1.5rem",
      }}
    >
      {/* =====================================================================
          Main Registration Card
      ===================================================================== */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "1rem",
          border: "1px solid #ebe5dc",
          padding: "2.5rem 2.25rem",
          width: "100%",
          maxWidth: "520px",
          boxShadow: "0 4px 20px rgba(120, 80, 40, 0.06), 0 1px 3px rgba(120, 80, 40, 0.04)",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* Brand Header */}
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          {/* Official UniGo Emblem Logo */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "0.875rem" }}>
            <UniGoLogo size={68} />
          </div>

          <h1
            style={{
              margin: "0 0 0.25rem 0",
              fontSize: "1.75rem",
              fontWeight: "700",
              color: "#1c1917",
              letterSpacing: "-0.02em",
              lineHeight: "1.2",
            }}
          >
            UniGo
          </h1>

          <p
            style={{
              margin: "0 0 0.5rem 0",
              color: "#78716c",
              fontSize: "0.875rem",
              lineHeight: "1.4",
            }}
          >
            Student Transport Portal Registration
          </p>

          <span
            style={{
              display: "inline-block",
              fontSize: "0.6875rem",
              fontWeight: "700",
              color: "#c2410c",
              backgroundColor: "#ffedd5",
              border: "1px solid #fed7aa",
              padding: "0.15rem 0.6rem",
              borderRadius: "9999px",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            FAST-NUCES CFD Campus
          </span>
        </div>

        {/* Feedback Boxes */}
        {error && (
          <div
            style={{
              backgroundColor: "#fff7ed",
              border: "1px solid #fed7aa",
              color: "#c2410c",
              padding: "0.75rem 1rem",
              borderRadius: "0.5rem",
              fontSize: "0.8125rem",
              marginBottom: "1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              lineHeight: "1.4",
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            style={{
              backgroundColor: "#f0fdf4",
              border: "1px solid #bbf7d0",
              color: "#15803d",
              padding: "0.75rem 1rem",
              borderRadius: "0.5rem",
              fontSize: "0.8125rem",
              marginBottom: "1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              lineHeight: "1.4",
            }}
          >
            <CheckCircle size={16} style={{ flexShrink: 0 }} />
            <span>{success}</span>
          </div>
        )}

        {/* Form Fields */}
        <form onSubmit={handleSubmit}>
          {/* Row 1: Reg No & Full Name */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
            <div>
              <label
                htmlFor="reg-no"
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: "600",
                  color: "#78716c",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  marginBottom: "0.35rem",
                }}
              >
                Roll / Reg No *
              </label>
              <input
                id="reg-no"
                type="text"
                name="reg_no"
                required
                placeholder="e.g. 23F-0787"
                value={formData.reg_no}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.875rem",
                  backgroundColor: "#faf8f5",
                  border: "1px solid #ebe5dc",
                  borderRadius: "0.5rem",
                  fontSize: "0.875rem",
                  color: "#1c1917",
                  outline: "none",
                  transition: "all 0.15s ease",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => {
                  e.target.style.backgroundColor = "#ffffff";
                  e.target.style.borderColor = "#ea580c";
                  e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                }}
                onBlur={(e) => {
                  e.target.style.backgroundColor = "#faf8f5";
                  e.target.style.borderColor = "#ebe5dc";
                  e.target.style.boxShadow = "none";
                }}
              />
            </div>

            <div>
              <label
                htmlFor="full-name"
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: "600",
                  color: "#78716c",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  marginBottom: "0.35rem",
                }}
              >
                Full Name *
              </label>
              <input
                id="full-name"
                type="text"
                name="full_name"
                required
                placeholder="Nirmal Muskan"
                value={formData.full_name}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.875rem",
                  backgroundColor: "#faf8f5",
                  border: "1px solid #ebe5dc",
                  borderRadius: "0.5rem",
                  fontSize: "0.875rem",
                  color: "#1c1917",
                  outline: "none",
                  transition: "all 0.15s ease",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => {
                  e.target.style.backgroundColor = "#ffffff";
                  e.target.style.borderColor = "#ea580c";
                  e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                }}
                onBlur={(e) => {
                  e.target.style.backgroundColor = "#faf8f5";
                  e.target.style.borderColor = "#ebe5dc";
                  e.target.style.boxShadow = "none";
                }}
              />
            </div>
          </div>

          {/* Row 2: University Email */}
          <div style={{ marginBottom: "1rem" }}>
            <label
              htmlFor="email"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: "600",
                color: "#78716c",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                marginBottom: "0.35rem",
              }}
            >
              University Email *
            </label>
            <input
              id="email"
              type="email"
              name="email"
              required
              placeholder="f230787@cfd.nu.edu.pk"
              value={formData.email}
              onChange={handleChange}
              style={{
                width: "100%",
                padding: "0.65rem 0.875rem",
                backgroundColor: "#faf8f5",
                border: "1px solid #ebe5dc",
                borderRadius: "0.5rem",
                fontSize: "0.875rem",
                color: "#1c1917",
                outline: "none",
                transition: "all 0.15s ease",
                boxSizing: "border-box",
              }}
              onFocus={(e) => {
                e.target.style.backgroundColor = "#ffffff";
                e.target.style.borderColor = "#ea580c";
                e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
              }}
              onBlur={(e) => {
                e.target.style.backgroundColor = "#faf8f5";
                e.target.style.borderColor = "#ebe5dc";
                e.target.style.boxShadow = "none";
              }}
            />
          </div>

          {/* Row 3: Password & Student Type */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
            <div>
              <label
                htmlFor="reg-password"
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: "600",
                  color: "#78716c",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  marginBottom: "0.35rem",
                }}
              >
                Password (Min 8) *
              </label>
              <input
                id="reg-password"
                type="password"
                name="password"
                required
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.875rem",
                  backgroundColor: "#faf8f5",
                  border: "1px solid #ebe5dc",
                  borderRadius: "0.5rem",
                  fontSize: "0.875rem",
                  color: "#1c1917",
                  outline: "none",
                  transition: "all 0.15s ease",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => {
                  e.target.style.backgroundColor = "#ffffff";
                  e.target.style.borderColor = "#ea580c";
                  e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                }}
                onBlur={(e) => {
                  e.target.style.backgroundColor = "#faf8f5";
                  e.target.style.borderColor = "#ebe5dc";
                  e.target.style.boxShadow = "none";
                }}
              />
            </div>

            <div>
              <label
                htmlFor="student-type"
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: "600",
                  color: "#78716c",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  marginBottom: "0.35rem",
                }}
              >
                Student Type *
              </label>
              <select
                id="student-type"
                name="student_type"
                value={formData.student_type}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.875rem",
                  backgroundColor: "#faf8f5",
                  border: "1px solid #ebe5dc",
                  borderRadius: "0.5rem",
                  fontSize: "0.875rem",
                  color: "#1c1917",
                  outline: "none",
                  transition: "all 0.15s ease",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => {
                  e.target.style.backgroundColor = "#ffffff";
                  e.target.style.borderColor = "#ea580c";
                  e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                }}
                onBlur={(e) => {
                  e.target.style.backgroundColor = "#faf8f5";
                  e.target.style.borderColor = "#ebe5dc";
                  e.target.style.boxShadow = "none";
                }}
              >
                <option value="day_scholar">Day Scholar (Daily Commuter)</option>
                <option value="hostelite">Hostelite (Weekend Commuter)</option>
              </select>
            </div>
          </div>

          {/* Row 4: Phone Number */}
          <div style={{ marginBottom: "1.5rem" }}>
            <label
              htmlFor="phone"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: "600",
                color: "#78716c",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                marginBottom: "0.35rem",
              }}
            >
              Phone Number (Optional)
            </label>
            <input
              id="phone"
              type="text"
              name="phone"
              placeholder="0300-1234567"
              value={formData.phone}
              onChange={handleChange}
              style={{
                width: "100%",
                padding: "0.65rem 0.875rem",
                backgroundColor: "#faf8f5",
                border: "1px solid #ebe5dc",
                borderRadius: "0.5rem",
                fontSize: "0.875rem",
                color: "#1c1917",
                outline: "none",
                transition: "all 0.15s ease",
                boxSizing: "border-box",
              }}
              onFocus={(e) => {
                e.target.style.backgroundColor = "#ffffff";
                e.target.style.borderColor = "#ea580c";
                e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
              }}
              onBlur={(e) => {
                e.target.style.backgroundColor = "#faf8f5";
                e.target.style.borderColor = "#ebe5dc";
                e.target.style.boxShadow = "none";
              }}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              padding: "0.75rem",
              backgroundColor: "#c2410c",
              color: "#ffffff",
              border: "none",
              borderRadius: "0.5rem",
              fontSize: "0.875rem",
              fontWeight: "600",
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 2px 8px rgba(194, 65, 12, 0.25)",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.backgroundColor = "#9a3412";
            }}
            onMouseLeave={(e) => {
              if (!loading) e.currentTarget.style.backgroundColor = "#c2410c";
            }}
          >
            {loading ? (
              <span>Creating Account...</span>
            ) : (
              <>
                <span>Complete Registration</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        {/* Footer Navigation */}
        <div style={{ marginTop: "1.5rem", textAlign: "center", fontSize: "0.8125rem", color: "#78716c" }}>
          <span>Already registered? </span>
          <Link
            to="/login"
            style={{
              color: "#c2410c",
              fontWeight: "600",
              textDecoration: "none",
              transition: "color 0.15s ease",
            }}
            onMouseEnter={(e) => (e.target.style.color = "#9a3412")}
            onMouseLeave={(e) => (e.target.style.color = "#c2410c")}
          >
            Sign In here →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
