import React, { useState, useEffect } from "react";
import emailjs from "@emailjs/browser";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, query, where, getDocs, doc, getDoc, setDoc, serverTimestamp, onSnapshot } from "firebase/firestore";
import AuthHeroSvg from "./AuthHeroSvg.jsx";
import PigeonLogo from "./PigeonLogo.jsx";
import RegisterSubBox from "./RegisterSubBox.jsx";

const ADMIN_EMAIL = "zoho5780@gmail.com";
const EMAILJS_SERVICE_ID = "service_s2m1xaf";
const EMAILJS_TEMPLATE_ID = "template_cbkwzvn";
const EMAILJS_PUBLIC_KEY = "f5-_hqgKBMHPvfz2L";

function isFakeUtrPattern(utr) {
  if (!/^\d{12}$/.test(utr)) return true;
  if (/^(\d)\1{11}$/.test(utr)) return true;
  if (["123456789012", "012345678901", "987654321098"].includes(utr)) return true;
  return false;
}

export default function AuthScreen({ auth }) {
  const db = getFirestore();
  const [screen, setScreen] = useState("welcome");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [utr, setUtr] = useState("");
  const [vipList, setVipList] = useState([]);
  const [sentOtp, setSentOtp] = useState("");
  const [userOtp, setUserOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    return onSnapshot(doc(db, "settings", "vip_access"), (snap) => {
      setVipList(snap.exists() ? (snap.data().emails || []).map((m) => String(m).toLowerCase().trim()) : []);
    });
  }, [db]);

  useEffect(() => {
    const handler = (e) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (installPrompt) { installPrompt.prompt(); await installPrompt.userChoice; setInstallPrompt(null); }
    else alert("To install on phone: Tap Browser Menu (⋮ or Share) → 'Add to Home Screen' / 'Install App'.");
  };

  const internalPass = (mail) => `HFLP_${btoa(mail).slice(0, 14)}_99#`;
  const cleanEmail = email.trim().toLowerCase();
  const isVipEmail = cleanEmail === ADMIN_EMAIL || vipList.includes(cleanEmail);

  const handleSendOtp = async (e, isReg) => {
    e.preventDefault();
    if (!cleanEmail.includes("@")) return alert("Enter a valid Gmail address.");
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, "users"), where("email", "==", cleanEmail)));
      const vipSnap = await getDoc(doc(db, "settings", "vip_access"));
      const freshVips = vipSnap.exists() ? (vipSnap.data().emails || []).map((m) => String(m).toLowerCase().trim()) : vipList;
      const isVip = cleanEmail === ADMIN_EMAIL || freshVips.includes(cleanEmail);

      if (!isReg && snap.empty && !isVip) {
        setLoading(false);
        return alert("❌ Account not found! Tap 'Create New Account' first.");
      }
      if (isReg && !snap.empty) {
        setLoading(false);
        return alert("This Gmail is already registered! Please use Sign In instead.");
      }

      const cleanUtr = utr.replace(/\D/g, "");
      if (isReg && !isVip) {
        if (isFakeUtrPattern(cleanUtr)) {
          setLoading(false);
          return alert("❌ Invalid or fake 12-digit UTR! Pay ₹45 via GPay/PhonePe and enter the real 12-digit UPI UTR.");
        }
        const usedSnap = await getDoc(doc(db, "used_utrs", cleanUtr));
        const dupUserSnap = await getDocs(query(collection(db, "users"), where("lastUtr", "==", cleanUtr)));
        if (usedSnap.exists() || !dupUserSnap.empty) {
          setLoading(false);
          return alert("❌ Duplicate UTR! This 12-digit UTR has already been used on another Gmail account.");
        }
      }

      const code = String(Math.floor(100000 + Math.random() * 900000));
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { to_email: cleanEmail, email: cleanEmail, otp_code: code, otp: code, passcode: code }, { publicKey: EMAILJS_PUBLIC_KEY });
      if (isReg && !isVip && cleanUtr) {
        const note = `NEW ₹45 PAYMENT (SIGNUP)\nName: ${fullName.trim()}\nGmail: ${cleanEmail}\nUTR: ${cleanUtr}\nVerify in GPay before approving!`;
        emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { to_email: ADMIN_EMAIL, email: ADMIN_EMAIL, otp_code: note, otp: note, passcode: note, message: note }, { publicKey: EMAILJS_PUBLIC_KEY }).catch(() => {});
      }
      setSentOtp(code);
      alert(`6-digit OTP sent to ${cleanEmail}!`);
    } catch (err) { alert(err?.text || err?.message || "Failed to send OTP"); }
    setLoading(false);
  };


  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (userOtp.trim() !== sentOtp) return alert("Incorrect 6-digit OTP! Check your Gmail and try again.");
    const cleanUtr = utr.replace(/\D/g, "");
    setLoading(true);
    try {
      window.localStorage.setItem("hflp_new_login", "1");
      if (fullName.trim()) window.localStorage.setItem("hflp_name", fullName.trim());
      if (!isVipEmail && cleanUtr) window.localStorage.setItem("hflp_utr", cleanUtr);
      let cred;
      try { cred = await signInWithEmailAndPassword(auth, cleanEmail, internalPass(cleanEmail)); }
      catch { cred = await createUserWithEmailAndPassword(auth, cleanEmail, internalPass(cleanEmail)); }
      if (!isVipEmail && cleanUtr.length === 12 && cred?.user?.uid) {
        await setDoc(doc(db, "used_utrs", cleanUtr), {
          email: cleanEmail, uid: cred.user.uid, createdAt: serverTimestamp()
        }).catch(() => {});
      }
    } catch (err) { alert(err.message.replace("Firebase:", "").trim()); }
    setLoading(false);
  };

  const pillInput = { width: "100%", padding: "10px 14px", borderRadius: 12, border: "none", background: "#e8f0ea", color: "#0f172a", fontSize: 13, boxSizing: "border-box" };
  const greenPill = { width: "100%", padding: "12px", borderRadius: 22, border: "none", background: "#2e6f40", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" };

  if (screen === "welcome") {
    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(170deg, #022c22 0%, #064e3b 48%, #0f172a 100%)", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "36px 22px 28px", color: "#fff", boxSizing: "border-box" }}>
        <div style={{ textAlign: "center", marginTop: 12 }}>
          <div style={{ display: "inline-flex", padding: 6, borderRadius: "50%", background: "rgba(52,211,153,0.18)", border: "2px solid #34d399", boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }}>
            <PigeonLogo size={84} />
          </div>
          <div style={{ marginTop: 12, fontSize: 11, fontWeight: 800, letterSpacing: 2, color: "#6ee7b7", textTransform: "uppercase" }}>High-Flyer Loft Pro</div>
          <h1 style={{ fontSize: 28, lineHeight: 1.2, margin: "8px 0 10px", fontWeight: 800 }}>Complete Loft &<br />Tournament Manager</h1>
          <p style={{ margin: 0, fontSize: 13, color: "#a7f3d0", opacity: 0.9 }}>Pedigree • Flying Logs • Live Munsif Scoreboards</p>
        </div>
        <div style={{ width: "100%", maxWidth: 380, margin: "0 auto", display: "grid", gap: 10 }}>
          <button type="button" onClick={() => { setScreen("login"); setSentOtp(""); }} style={{ width: "100%", padding: 14, borderRadius: 14, border: "none", background: "#10b981", color: "#022c22", fontWeight: 800, fontSize: 15, cursor: "pointer", boxShadow: "0 4px 14px rgba(16,185,129,0.4)" }}>🔑 Sign In to My Loft</button>
          <button type="button" onClick={() => { setScreen("register"); setSentOtp(""); }} style={{ width: "100%", padding: 13, borderRadius: 14, border: "1.5px solid rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.1)", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>✨ Create New Account (₹45 / 6 Months)</button>
          <div style={{ height: 1, background: "rgba(255,255,255,0.12)", margin: "4px 0" }} />
          <button type="button" onClick={() => { window.location.search = "?scores=1"; }} style={{ width: "100%", padding: 12, borderRadius: 14, border: "1px solid #fbbf24", background: "rgba(251,191,36,0.14)", color: "#fde68a", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>🏆 Watch Live Scoreboards (No Login)</button>
          <button type="button" onClick={handleInstall} style={{ width: "100%", padding: 10, borderRadius: 12, border: "none", background: "transparent", color: "#6ee7b7", fontSize: 12, fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}>📲 Install Full-Screen App on Phone</button>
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
              {isVipEmail && (
                <div style={{ background: "#ecfdf5", border: "1.5px solid #10b981", borderRadius: 12, padding: 10, fontSize: 12, fontWeight: 700, color: "#065f46" }}>
                  ⭐ VIP Free Access Approved — No ₹45 Payment Needed!
                </div>
              )}
              {isReg && !isVipEmail && <RegisterSubBox utr={utr} setUtr={setUtr} pillInput={pillInput} />}
              <button type="submit" disabled={loading} style={greenPill}>{loading ? "Checking & Sending OTP..." : "Send 6-Digit OTP"}</button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={{ display: "grid", gap: 10 }}>
              <input type="text" maxLength={6} placeholder="Enter 6-Digit OTP from Gmail *" value={userOtp} onChange={(e) => setUserOtp(e.target.value)} required style={{ ...pillInput, textAlign: "center", letterSpacing: 6, fontWeight: 800, fontSize: 18 }} />
              <button type="submit" disabled={loading} style={greenPill}>{loading ? "Verifying..." : "Verify & Open Loft"}</button>
              <button type="button" onClick={() => setSentOtp("")} style={{ background: "none", border: "none", color: "#15803d", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Change Gmail / Resend OTP</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
