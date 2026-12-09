import React, { useState, useEffect } from "react";
import { sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { getFirestore, collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import AuthHeroSvg from "./AuthHeroSvg.jsx";
import PigeonLogo from "./PigeonLogo.jsx";
import RegisterSubBox from "./RegisterSubBox.jsx";

const EMAILJS_SERVICE_ID = "service_s2m1xaf";
const EMAILJS_TEMPLATE_ID = "template_cbkwzvn";
const EMAILJS_PUBLIC_KEY = "f5-_hqgKBMHPvfz2L";export default function AuthScreen({ auth }) {
  const db = getFirestore();
  const [screen, setScreen] = useState("welcome");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [utr, setUtr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      const savedEmail = window.localStorage.getItem("hflp_email") || window.prompt("Confirm your Gmail to finish signing in:");
      if (savedEmail) {
        signInWithEmailLink(auth, savedEmail.trim(), window.location.href)
          .then(() => { window.localStorage.removeItem("hflp_email"); window.history.replaceState({}, "", "/"); })
          .catch((err) => alert(err.message));
      }
    }
  }, [auth]);

   const sendOtpLink = async (e, isRegister) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean.includes("@")) return alert("Enter a valid Gmail address.");
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, "users"), where("email", "==", clean)));
      const vipSnap = await getDoc(doc(db, "settings", "vip_access"));
      const res = await fetch("https://emailjs.com", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_id: EMAILJS_SERVICE_ID, template_id: EMAILJS_TEMPLATE_ID, user_id: EMAILJS_PUBLIC_KEY, template_params: { to_email: clean, otp_code: code } })
      });

      const isVip = vipSnap.exists() && (vipSnap.data().emails || []).includes(clean);
      if (!isRegister && snap.empty && !isVip) {
        setLoading(false);
        return alert("Error: Account not found! New users must tap 'Create an account' first (or tap the 'G' button below if you signed up with Google).");
      }
      if (isRegister && !snap.empty) {
        setLoading(false);
        return alert("This Gmail is already registered! Please use Sign In instead.");
      }
      if (isRegister && !isVip && utr.trim().length < 6) {
        setLoading(false);
        return alert("Please pay ₹45 via UPI and enter your valid 12-digit UTR to generate your registration OTP link!");
      }
      window.localStorage.setItem("hflp_email", clean);
      if (fullName.trim()) window.localStorage.setItem("hflp_name", fullName.trim());
      if (utr.trim()) window.localStorage.setItem("hflp_utr", utr.trim());
      await sendSignInLinkToEmail(auth, clean, { url: window.location.origin, handleCodeInApp: true });
      alert(`Sign-in link sent to ${clean}! Open your Gmail inbox (and check Spam) and tap the link to enter.`);
    } catch (err) { alert(err.message.replace("Firebase:", "").trim()); }
    setLoading(false);
  };


  const pillInput = { width: "100%", padding: "10px 14px", borderRadius: 12, border: "none", background: "#e8f0ea", color: "#0f172a", fontSize: 13, boxSizing: "border-box" };
  const greenPill = { width: "100%", padding: "12px", borderRadius: 22, border: "none", background: "#2e6f40", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" };

  if (screen === "welcome") {
    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(160deg, #064e3b 0%, #14532d 60%, #052e16 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <div style={{ width: "100%", maxWidth: 360, borderRadius: 26, padding: "36px 24px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.16)", color: "#fff" }}>
          <PigeonLogo size={68} />
          <h1 style={{ fontSize: 30, lineHeight: 1.2, margin: "18px 0 28px", fontWeight: 800 }}>The best<br />app for<br />your pigeons</h1>
          <button type="button" onClick={() => setScreen("login")} style={{ width: "100%", padding: 12, borderRadius: 22, border: "1px solid rgba(255,255,255,0.35)", background: "rgba(255,255,255,0.22)", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", marginBottom: 12 }}>Sign in</button>
          <div style={{ textAlign: "center" }}><button type="button" onClick={() => setScreen("register")} style={{ background: "none", border: "none", color: "#d1fae5", fontSize: 13, fontWeight: 600, cursor: "pointer", textDecoration: "underline" }}>Create an account</button></div>
          <button type="button" onClick={() => { window.location.search = "?scores=1"; }} style={{ width: "100%", marginTop: 26, padding: 10, borderRadius: 14, border: "1px solid rgba(255,255,255,0.25)", background: "rgba(0,0,0,0.25)", color: "#ecfdf5", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>👁️ Watch Live Scoreboards (No Login)</button>
        </div>
      </div>
    );
  }

  const isReg = screen === "register";
  return (
    <div style={{ minHeight: "100vh", background: "#e2ece5", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <div style={{ width: "100%", maxWidth: 370, background: "#fff", borderRadius: 26, overflow: "hidden", boxShadow: "0 12px 30px rgba(6,78,59,0.15)" }}>
        <AuthHeroSvg onBack={() => setScreen("welcome")} />
        <div style={{ padding: "8px 24px 24px", textAlign: "center" }}>
          <h2 style={{ margin: "0 0 4px", color: "#14532d", fontSize: 22 }}>{isReg ? "Register" : "Welcome Back"}</h2>
          <p style={{ margin: "0 0 14px", fontSize: 12, color: "#64748b" }}>{isReg ? "Pay ₹45 (6 Months) & generate OTP link" : "Sign in to your registered loft"}</p>
          <form onSubmit={(e) => sendOtpLink(e, isReg)} style={{ display: "grid", gap: 10 }}>
            {isReg && <input type="text" placeholder="👤 Full Name / Loft Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} required style={pillInput} />}
            <input type="email" placeholder="✉️ user@gmail.com *" value={email} onChange={(e) => setEmail(e.target.value)} required style={pillInput} />
            {isReg && <RegisterSubBox utr={utr} setUtr={setUtr} pillInput={pillInput} />}
            <button type="submit" disabled={loading} style={greenPill}>{loading ? "Sending..." : isReg ? "Verify ₹45 & Generate OTP Link" : "Send Sign-In OTP Link"}</button>
          </form>
          <div style={{ margin: "12px 0 6px", fontSize: 11, color: "#94a3b8" }}>Or continue with</div>
          <button type="button" onClick={() => signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => alert(e.message))} style={{ width: 40, height: 40, borderRadius: "50%", border: "1.5px solid #cbd5e1", background: "#fff", fontWeight: 800, color: "#ea4335", fontSize: 15, cursor: "pointer" }}>G</button>
          <div style={{ marginTop: 12, fontSize: 12, color: "#64748b" }}>
            {isReg ? "Already have an account? " : "Don't have an account? "}
            <span onClick={() => setScreen(isReg ? "login" : "register")} style={{ color: "#166534", fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}>{isReg ? "Sign in" : "Sign up"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
