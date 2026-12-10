import React, { useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { getFirestore, collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import AuthHeroSvg from "./AuthHeroSvg.jsx";
import PigeonLogo from "./PigeonLogo.jsx";
import RegisterSubBox from "./RegisterSubBox.jsx";

const EMAILJS_SERVICE_ID = "service_s2m1xaf";
const EMAILJS_TEMPLATE_ID = "template_cbkwzvn";
const EMAILJS_PUBLIC_KEY = "f5-_hqgKBMHPvfz2L";

export default function AuthScreen({ auth }) {
  const db = getFirestore();
  const [screen, setScreen] = useState("welcome");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [utr, setUtr] = useState("");
  const [sentOtp, setSentOtp] = useState("");
  const [userOtp, setUserOtp] = useState("");
  const [loading, setLoading] = useState(false);

  const internalPass = (mail) => `HFLP_${btoa(mail).slice(0, 14)}_99#`;

    const handleSendOtp = async (e, isReg) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean.includes("@")) return alert("Enter a valid Gmail address.");
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, "users"), where("email", "==", clean)));
      const vipSnap = await getDoc(doc(db, "settings", "vip_access"));
      const isVip = vipSnap.exists() && (vipSnap.data().emails || []).includes(clean);
      if (!isReg && snap.empty && !isVip) { setLoading(false); return alert("Account not found! New users must tap 'Create an account' first."); }
      if (isReg && !snap.empty) { setLoading(false); return alert("Gmail already registered! Please use Sign In."); }
      if (isReg && !isVip && utr.trim().length < 6) { setLoading(false); return alert("Pay ₹45 via UPI and enter your 12-digit UTR to generate OTP!"); }
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const res = await fetch("https://emailjs.com", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: { to_email: clean, email: clean, otp_code: code, otp: code, passcode: code }
        })
      });
      if (!res.ok) throw new Error("EmailJS Error: " + (await res.text()));
      setSentOtp(code);
      alert(`6-digit OTP sent to ${clean}!`);
    } catch (err) { alert(err.message); }
    setLoading(false);
  };

   const handleSendOtp = async (e, isReg) => {
   e.preventDefault();
   const clean = email.trim().toLowerCase();
   if (!clean.includes("@")) return alert("Enter a valid Gmail address.");
   setLoading(true);
   try {
     const snap = await getDocs(query(collection(db, "users"), where("email", "==", clean)));
     const vipSnap = await getDoc(doc(db, "settings", "vip_access"));
     const isVip = vipSnap.exists() && (vipSnap.data().emails || []).includes(clean);
     if (!isReg && snap.empty && !isVip) { setLoading(false); return alert("Account not found! New users must tap 'Create an account' first."); }
     if (isReg && !snap.empty) { setLoading(false); return alert("Gmail already registered! Please use Sign In."); }
     if (isReg && !isVip && utr.trim().length < 6) { setLoading(false); return alert("Pay ₹45 via UPI and enter your 12-digit UTR to generate OTP!"); }
     const code = String(Math.floor(100000 + Math.random() * 900000));
     if (!window.emailjs) throw new Error("EmailJS script not loaded yet—refresh the page and try again.");
     await window.emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        { to_email: clean, email: clean, otp_code: code, otp: code, passcode: code },
        EMAILJS_PUBLIC_KEY
      );
      setSentOtp(code);
      alert(`6-digit OTP sent to ${clean}!`);
    } catch (err) { alert(err?.text || err?.message || "Failed to send OTP"); }
    setLoading(false);
  };


  const pillInput = { width: "100%", padding: "10px 14px", borderRadius: 12, border: "none", background: "#e8f0ea", color: "#0f172a", fontSize: 13, boxSizing: "border-box" };
  const greenPill = { width: "100%", padding: "12px", borderRadius: 22, border: "none", background: "#2e6f40", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" };

  if (screen === "welcome") {
    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(160deg, #064e3b 0%, #14532d 60%, #052e16 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <div style={{ width: "100%", maxWidth: 360, borderRadius: 26, padding: "36px 24px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.16)", color: "#fff" }}>
          <PigeonLogo size={68} /><h1 style={{ fontSize: 30, lineHeight: 1.2, margin: "18px 0 28px", fontWeight: 800 }}>The best<br />app for<br />your pigeons</h1>
          <button type="button" onClick={() => { setScreen("login"); setSentOtp(""); }} style={{ width: "100%", padding: 12, borderRadius: 22, border: "1px solid rgba(255,255,255,0.35)", background: "rgba(255,255,255,0.22)", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", marginBottom: 12 }}>Sign in</button>
          <div style={{ textAlign: "center" }}><button type="button" onClick={() => { setScreen("register"); setSentOtp(""); }} style={{ background: "none", border: "none", color: "#d1fae5", fontSize: 13, fontWeight: 600, cursor: "pointer", textDecoration: "underline" }}>Create an account</button></div>
          <button type="button" onClick={() => { window.location.search = "?scores=1"; }} style={{ width: "100%", marginTop: 26, padding: 10, borderRadius: 14, border: "1px solid rgba(255,255,255,0.25)", background: "rgba(0,0,0,0.25)", color: "#ecfdf5", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>👁️ Watch Live Scoreboards (No Login)</button>
        </div>
      </div>
    );
  }

  const isReg = screen === "register";
  return (
    <div style={{ minHeight: "100vh", background: "#e2ece5", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <div style={{ width: "100%", maxWidth: 370, background: "#fff", borderRadius: 26, overflow: "hidden", boxShadow: "0 12px 30px rgba(6,78,59,0.15)" }}>
        <AuthHeroSvg onBack={() => { setScreen("welcome"); setSentOtp(""); }} />
        <div style={{ padding: "8px 24px 24px", textAlign: "center" }}>
          <h2 style={{ margin: "0 0 4px", color: "#14532d", fontSize: 22 }}>{isReg ? "Register" : "Welcome Back"}</h2>
          <p style={{ margin: "0 0 14px", fontSize: 12, color: "#64748b" }}>{isReg ? "Pay ₹45 (6 Months) & verify 6-digit OTP" : "Enter Gmail to receive 6-digit OTP"}</p>
          {!sentOtp ? (
            <form onSubmit={(e) => handleSendOtp(e, isReg)} style={{ display: "grid", gap: 10 }}>
              {isReg && <input type="text" placeholder="👤 Full Name / Loft Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} required style={pillInput} />}
              <input type="email" placeholder="✉️ user@gmail.com *" value={email} onChange={(e) => setEmail(e.target.value)} required style={pillInput} />
              {isReg && <RegisterSubBox utr={utr} setUtr={setUtr} pillInput={pillInput} />}
              <button type="submit" disabled={loading} style={greenPill}>{loading ? "Sending OTP..." : "Send 6-Digit OTP"}</button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={{ display: "grid", gap: 10 }}>
              <input type="text" maxLength={6} placeholder="Enter 6-Digit OTP *" value={userOtp} onChange={(e) => setUserOtp(e.target.value)} required style={{ ...pillInput, textAlign: "center", fontSize: 18, letterSpacing: 6, fontWeight: 800 }} />
              <button type="submit" disabled={loading} style={greenPill}>{loading ? "Verifying..." : "Verify OTP & Enter Loft"}</button>
            </form>
          )}
          <div style={{ margin: "12px 0 6px", fontSize: 11, color: "#94a3b8" }}>Or 1-tap login with Google</div>
          <button type="button" onClick={() => signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => alert(e.message))} style={{ width: 40, height: 40, borderRadius: "50%", border: "1.5px solid #cbd5e1", background: "#fff", fontWeight: 800, color: "#ea4335", fontSize: 15, cursor: "pointer" }}>G</button>
        </div>
      </div>
    </div>
  );
}
