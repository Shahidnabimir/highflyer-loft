import React, { useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { s } from "./styles.js";
import PigeonLogo from "./PigeonLogo.jsx";

const EMAILJS_SERVICE_ID = "service_s2m1xaf";
const EMAILJS_TEMPLATE_ID = "template_cbkwzvn";
const EMAILJS_PUBLIC_KEY = "f5-_hqgKBMHPvfz2L";

export default function AuthScreen({ auth }) {
  const [mode, setMode] = useState("login"); // "login", "signup", or "reset"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) return alert("Please enter your email address.");
    if (password.length < 6) return alert("Password must be at least 6 characters.");
    if (mode === "signup" && password !== confirmPassword) {
      return alert("Password and Confirm Password do not match!");
    }

    setSending(true);
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    try {
      const domain = "api." + "emailjs" + ".com";
      const endpoint = "https://" + domain + "/api/v1.0/email/send";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: { to_email: email.trim(), otp_code: code }
        })
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to send OTP.");
      }
      setGeneratedOtp(code);
      setOtpSent(true);
      alert("6-Digit OTP sent to " + email);
    } catch (err) {
      alert(err.message);
    }
    setSending(false);
  };

  const handleVerifyAndEnter = async (e) => {
    e.preventDefault();
    if (enteredOtp.trim() !== generatedOtp) {
      return alert("Wrong OTP! Please check your email.");
    }
    try {
      if (mode === "signup") {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!email.trim()) return alert("Enter your registered email address first.");
    setSending(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      alert("Password reset link sent to " + email + "! Check your inbox or spam folder.");
      setMode("login");
    } catch (err) {
      alert(err.message);
    }
    setSending(false);
  };

  return (
    <div style={s.authBg}>
      <div style={s.authCard}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 16 }}>
          <PigeonLogo size={76} />
          <span style={{ ...s.badge, marginTop: 10 }}>HIGH-FLYER LOFT PRO</span>
          <h2 style={{ margin: "8px 0 2px", color: "#0f172a" }}>
            {mode === "signup" && "Create Loft Account"}
            {mode === "login" && "Loft Owner Login"}
            {mode === "reset" && "Reset Password"}
          </h2>
        </div>

        {mode === "reset" ? (
          <form onSubmit={handleResetPassword} style={s.col}>
            <label style={s.label}>Enter your registered Gmail to receive a reset link</label>
            <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
            <button type="submit" disabled={sending} style={s.greenBtn}>
              {sending ? "Sending Link..." : "Send Password Reset Link"}
            </button>
            <button type="button" onClick={() => setMode("login")} style={s.linkBtn}>
              Back to Login
            </button>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleSendOtp} style={s.col}>
            <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
            <input type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required style={s.input} />
            {mode === "signup" && (
              <input type="password" placeholder="Confirm Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required style={s.input} />
            )}
            <button type="submit" disabled={sending} style={s.greenBtn}>
              {sending ? "Sending OTP..." : "Send 6-Digit OTP"}
            </button>
            {mode === "login" && (
              <button type="button" onClick={() => setMode("reset")} style={{ ...s.linkBtn, fontSize: 12, marginTop: 4 }}>
                Forgot Password?
              </button>
            )}
          </form>
        ) : (
          <form onSubmit={handleVerifyAndEnter} style={s.col}>
            <label style={s.label}>Enter 6-Digit OTP sent to {email}</label>
            <input type="text" placeholder="Enter 6-Digit OTP" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value)} required style={s.input} />
            <button type="submit" style={s.greenBtn}>
              {mode === "signup" ? "Verify OTP & Sign Up" : "Verify OTP & Login"}
            </button>
            <button type="button" onClick={() => { setOtpSent(false); setEnteredOtp(""); }} style={s.linkBtn}>
              Back / Edit Email
            </button>
          </form>
        )}

        {mode !== "reset" && (
          <p style={{ marginTop: 16, fontSize: 13, textAlign: "center" }}>
            <button
              type="button"
              onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setOtpSent(false); setEnteredOtp(""); setConfirmPassword(""); }}
              style={s.linkBtn}
            >
              {mode === "signup" ? "Already have an account? Login" : "New user? Sign Up"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
