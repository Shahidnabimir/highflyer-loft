import React, { useState, useEffect } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";
import { s } from "./styles.js";
import PigeonLogo from "./PigeonLogo.jsx";

// Paste your 3 free keys from emailjs.com below to send real 6-digit Email OTPs
const EMAILJS_SERVICE_ID = "PASTE_SERVICE_ID";
const EMAILJS_TEMPLATE_ID = "PASTE_TEMPLATE_ID";
const EMAILJS_PUBLIC_KEY = "PASTE_PUBLIC_KEY";

export default function AuthScreen({ auth }) {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isAppMode, setIsAppMode] = useState(false);
  const [installingMsg, setInstallingMsg] = useState(false);

  const [method, setMethod] = useState("email"); // "email" (Free 6-Digit OTP) or "phone" (SMS OTP)
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Email 6-Digit OTP States
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);

  // Phone SMS OTP States
  const [phone, setPhone] = useState("+91");
  const [confirmObj, setConfirmObj] = useState(null);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    setIsAppMode(standalone);
    const handler = (e) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleDownloadClick = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === "accepted") setInstallingMsg(true);
    } else {
      alert("Tap your browser menu (⋮ at top-right in Chrome, or Share in Safari) and tap 'Install app' or 'Add to Home screen'.");
      setInstallingMsg(true);
    }
  };


  const handleSendEmailOtp = async (e) => {
    e.preventDefault();
    if (!email || password.length < 6) return alert("Enter a valid email and password (min 6 characters).");
    if (EMAILJS_PUBLIC_KEY === "PASTE_PUBLIC_KEY") {
      return alert("Admin setup needed: Add your free EmailJS keys in AuthScreen.jsx to send OTPs.");
    }
    setSending(true);
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    try {
      const res = await fetch("https://emailjs.com", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: { to_email: email.trim(), otp_code: code }
        })
      });
      if (!res.ok) throw new Error("Failed to send OTP email.");
      setGeneratedOtp(code);
      setOtpSent(true);
      alert("6-Digit OTP sent to " + email);
    } catch (err) {
      alert(err.message);
    }
    setSending(false);
  };

  const handleCompleteEmailSignUp = async (e) => {
    e.preventDefault();
    if (enteredOtp.trim() !== generatedOtp) return alert("Wrong OTP! Please check your email and try again.");
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSendPhoneOtp = async (e) => {
    e.preventDefault();
    if (phone.length < 10) return alert("Enter phone with +91 (e.g. +919876543210)");
    setSending(true);
    try {
      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", { size: "invisible" });
      }
      const confirmation = await signInWithPhoneNumber(auth, phone.trim(), window.recaptchaVerifier);
      setConfirmObj(confirmation);
      alert("SMS OTP Sent to " + phone);
    } catch (err) { alert(err.message); }
    setSending(false);
  };

  // BROWSER LINK VIEW: ONLY SHOWS DOWNLOAD & INSTALL APP
  if (!isAppMode) {
    return (
      <div style={s.authBg}>
        <div style={{ ...s.authCard, textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
            <PigeonLogo size={96} />
          </div>
          <span style={s.badge}>OFFICIAL LOFT & TOURNAMENT APP</span>
          <h2 style={{ margin: "12px 0 6px", color: "#0f172a" }}>High-Flyer Loft Pro</h2>
          <p style={{ margin: "0 0 20px", color: "#64748b", fontSize: 14 }}>
            Install the app onto your phone to register your loft, log 500+ flights, and join 60-loft live tournaments.
          </p>
          <button type="button" onClick={handleDownloadClick} style={{ ...s.greenBtn, width: "100%", fontSize: 16, padding: 14 }}>
            ⬇ Download & Install App
          </button>
          {installingMsg && (
            <div style={{ marginTop: 14, padding: 10, background: "#ecfdf5", color: "#065f46", borderRadius: 8, fontSize: 13, fontWeight: 600 }}>
              Installing... Wait 10–15 seconds, then open the High-Flyer icon from your phone's Home Screen!
            </div>
          )}
        </div>
      </div>
    );
  }

  // INSTALLED PHONE APP VIEW: MANDATORY OTP SIGN UP / LOGIN
  return (
    <div style={s.authBg}>
      <div style={s.authCard}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 14 }}>
          <PigeonLogo size={76} />
          <span style={{ ...s.badge, marginTop: 10 }}>HIGH-FLYER LOFT PRO</span>
          <h2 style={{ margin: "8px 0 2px", color: "#0f172a" }}>{isSignUp ? "Create Loft Account (OTP Required)" : "Loft Owner Login"}</h2>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button type="button" onClick={() => { setMethod("email"); setOtpSent(false); }} style={method === "email" ? { ...s.darkBtn, flex: 1, padding: 10 } : { ...s.logoutBtn, flex: 1, color: "#0f172a", borderColor: "#cbd5e1" }}>Email OTP</button>
          <button type="button" onClick={() => setMethod("phone")} style={method === "phone" ? { ...s.darkBtn, flex: 1, padding: 10 } : { ...s.logoutBtn, flex: 1, color: "#0f172a", borderColor: "#cbd5e1" }}>Phone SMS OTP</button>
        </div>

        {method === "email" ? (
          isSignUp ? (
            !otpSent ? (
              <form onSubmit={handleSendEmailOtp} style={s.col}>
                <input type="email" placeholder="Your Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
                <input type="password" placeholder="Create Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required style={s.input} />
                <button type="submit" disabled={sending} style={s.greenBtn}>{sending ? "Sending OTP..." : "Send 6-Digit OTP to Email"}</button>
              </form>
            ) : (
              <form onSubmit={handleCompleteEmailSignUp} style={s.col}>
                <label style={s.label}>Enter 6-Digit OTP sent to {email}</label>
                <input type="text" placeholder="Enter 6-digit OTP" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value)} required style={s.input} />
                <button type="submit" style={s.greenBtn}>Verify OTP & Complete Sign Up</button>
                <button type="button" onClick={() => setOtpSent(false)} style={s.linkBtn}>Change Email</button>
              </form>
            )
          ) : (
            <form onSubmit={handleEmailLogin} style={s.col}>
              <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
              <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={s.input} />
              <button type="submit" style={s.greenBtn}>Login to Loft</button>
            </form>
          )
        ) : (
          !confirmObj ? (
            <form onSubmit={handleSendPhoneOtp} style={s.col}>
              <label style={s.label}>Phone Number (with +91)</label>
              <input type="tel" placeholder="+919876543210" value={phone} onChange={(e) => setPhone(e.target.value)} required style={s.input} />
              <div id="recaptcha-container"></div>
              <button type="submit" disabled={sending} style={s.greenBtn}>{sending ? "Sending SMS..." : "Send SMS OTP"}</button>
            </form>
          ) : (
            <form onSubmit={async (e) => { e.preventDefault(); try { await confirmObj.confirm(enteredOtp.trim()); } catch (err) { alert("Wrong OTP: " + err.message); } }} style={s.col}>
              <label style={s.label}>Enter SMS OTP sent to {phone}</label>
              <input type="text" placeholder="123456" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value)} required style={s.input} />
              <button type="submit" style={s.greenBtn}>Verify & Enter App</button>
            </form>
          )
        )}

        {method === "email" && (
          <p style={{ marginTop: 14, fontSize: 13, textAlign: "center" }}>
            <button type="button" onClick={() => { setIsSignUp(!isSignUp); setOtpSent(false); }} style={s.linkBtn}>
              {isSignUp ? "Already verified? Login here" : "New loft owner? Sign Up with OTP"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
