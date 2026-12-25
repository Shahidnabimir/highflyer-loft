import React, { useState, useEffect } from "react";
import emailjs from "@emailjs/browser";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, query, where, getDocs, doc, getDoc, setDoc, serverTimestamp, onSnapshot } from "firebase/firestore";
import PigeonLogo from "./PigeonLogo.jsx";

const ADMIN_EMAIL = "zoho5780@gmail.com";
const EMAILJS_SERVICE_ID = "service_s2m1xaf";
const EMAILJS_TEMPLATE_ID = "template_cbkwzvn";
const EMAILJS_PUBLIC_KEY = "f5-_hqgKBMHPvfz2L";

export default function AuthScreen({ auth }) {
  const db = getFirestore();
  const [screen, setScreen] = useState("welcome");
  const [loftName, setLoftName] = useState("");
  const [email, setEmail] = useState("");
  const [vipList, setVipList] = useState([]);
  const [sentOtp, setSentOtp] = useState("");
  const [userOtp, setUserOtp] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubVip = onSnapshot(doc(db, "settings", "vip_access"), (snap) => {
      setVipList(snap.exists() ? (snap.data().emails || []).map((m) => String(m).toLowerCase().trim()) : []);
    });
    return () => unsubVip();
  }, [db]);

  const internalPass = (mail) => `HFLP_${btoa(mail).slice(0, 14)}_99#`;
  const cleanEmail = email.trim().toLowerCase();
  const isVipEmail = cleanEmail === ADMIN_EMAIL || vipList.includes(cleanEmail);

  const handleSendTrialOtp = async (e) => {
    e.preventDefault();
    if (!loftName.trim() || !cleanEmail.includes("@")) {
      return alert("Enter your Loft Name and a valid Gmail address.");
    }
    setLoading(true);
    try {
      const userSnap = await getDocs(query(collection(db, "users"), where("email", "==", cleanEmail)));
      if (!userSnap.empty) {
        setLoading(false);
        return alert("This Gmail is already registered! Tap 'Sign In to My Loft' instead.");
      }

      const code = String(Math.floor(100000 + Math.random() * 900000));
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        { to_email: cleanEmail, email: cleanEmail, otp_code: code, otp: code, passcode: code },
        { publicKey: EMAILJS_PUBLIC_KEY }
      );
      setSentOtp(code);
      alert(`6-digit OTP sent to ${cleanEmail}!`);
    } catch (err) {
      alert(err?.text || err?.message || "Failed to send OTP");
    }
    setLoading(false);
  };

  const handleSendLoginOtp = async (e) => {
    e.preventDefault();
    if (!cleanEmail.includes("@")) return alert("Enter a valid Gmail address.");
    setLoading(true);
    try {
      const userSnap = await getDocs(query(collection(db, "users"), where("email", "==", cleanEmail)));
      const utrSnap = await getDocs(query(collection(db, "used_utrs"), where("email", "==", cleanEmail)));
      const approvedUtr = utrSnap.docs.find((d) => d.data().status === "approved");

      if (userSnap.empty && !approvedUtr && !isVipEmail) {
        setLoading(false);
        return alert("❌ Account not found! Tap 'Start 5-Day Free Trial' to create your loft.");
      }

      const code = String(Math.floor(100000 + Math.random() * 900000));
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        { to_email: cleanEmail, email: cleanEmail, otp_code: code, otp: code, passcode: code },
        { publicKey: EMAILJS_PUBLIC_KEY }
      );
      setSentOtp(code);
      alert(`6-digit OTP sent to ${cleanEmail}!`);
    } catch (err) {
      alert(err?.text || err?.message || "Failed to send OTP");
    }
    setLoading(false);
  };
// --- END OF PART 1 ---


    const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (userOtp.trim() !== sentOtp) return alert("Incorrect 6-digit OTP!");
    setLoading(true);
    try {
      window.localStorage.setItem("hflp_new_login", "1");

      let cred;
      try {
        cred = await signInWithEmailAndPassword(auth, cleanEmail, internalPass(cleanEmail));
      } catch {
        cred = await createUserWithEmailAndPassword(auth, cleanEmail, internalPass(cleanEmail));
      }

      if (cred?.user?.uid) {
        const userRef = doc(db, "users", cred.user.uid);
        const existingUserDoc = await getDoc(userRef);

        const utrSnap = await getDocs(query(collection(db, "used_utrs"), where("email", "==", cleanEmail)));
        const approvedDoc = utrSnap.docs.find((d) => d.data().status === "approved");
        const approvedData = approvedDoc?.data();

        if (approvedData) {
          if (approvedData.loftName) window.localStorage.setItem("hflp_name", approvedData.loftName);
          const expiryMs = approvedData.subscriptionExpiryMs || (Date.now() + 180 * 24 * 60 * 60 * 1000);
          await setDoc(userRef, {
            email: cleanEmail,
            loftName: approvedData.loftName || "",
            ownerName: approvedData.loftName || "",
            lastUtr: approvedData.utr || "",
            paymentStatus: "paid",
            subscriptionExpiryMs: expiryMs
          }, { merge: true }).catch(() => {});
        } else if (!existingUserDoc.exists()) {
          const cleanLoft = loftName.trim() || "My Loft";
          window.localStorage.setItem("hflp_name", cleanLoft);
          const fiveDaysExpiryMs = Date.now() + 5 * 24 * 60 * 60 * 1000;

          await setDoc(userRef, {
            email: cleanEmail,
            loftName: cleanLoft,
            ownerName: cleanLoft,
            paymentStatus: "trial",
            subscriptionExpiryMs: fiveDaysExpiryMs,
            createdAt: serverTimestamp()
          });
        }
      }
    } catch (err) {
      alert(err.message.replace("Firebase:", "").trim());
    }
    setLoading(false);
  };

  const inp = { width: "100%", padding: "11px 14px", borderRadius: 12, border: "none", background: "#e8f0ea", color: "#0f172a", fontSize: 13, boxSizing: "border-box" };
  const btn = { width: "100%", padding: "12px", borderRadius: 14, border: "none", background: "#10b981", color: "#022c22", fontWeight: 800, fontSize: 14, cursor: "pointer" };

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(170deg, #022c22 0%, #064e3b 48%, #0f172a 100%)", display: "flex", flexDirection: "column", justifyContent: "center", padding: "24px 18px", color: "#fff", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 380, width: "100%", margin: "0 auto", textAlign: "center" }}>
        <div style={{ display: "inline-flex", padding: 6, borderRadius: "50%", background: "rgba(52,211,153,0.18)", border: "2px solid #34d399" }}><PigeonLogo size={74} /></div>
        <h2 style={{ margin: "10px 0 4px", fontSize: 22, fontWeight: 900 }}>High-Flyer Loft</h2>
        <p style={{ margin: "0 0 18px", fontSize: 12, color: "#a7f3d0" }}>Live Kabootar Baazi Scoreboard &amp; Loft Manager</p>

        {screen === "welcome" && (
          <div style={{ display: "grid", gap: 10 }}>
            <button type="button" onClick={() => { setScreen("register"); setSentOtp(""); }} style={btn}>✨ Start 5-Day Free Trial (No Payment)</button>
            <button type="button" onClick={() => { setScreen("login"); setSentOtp(""); }} style={{ ...btn, background: "rgba(255,255,255,0.12)", color: "#fff", border: "1.5px solid rgba(255,255,255,0.3)" }}>🔑 Sign In to My Loft</button>
            <button type="button" onClick={() => { window.location.search = "?scores=1"; }} style={{ ...btn, background: "#1e3a8a", color: "#fff" }}>📊 View Live Tournament Scores</button>
          </div>
        )}

        {screen === "register" && (
          <form onSubmit={sentOtp ? handleVerifyOtp : handleSendTrialOtp} style={{ display: "grid", gap: 10, textAlign: "left", background: "rgba(255,255,255,0.08)", padding: 16, borderRadius: 14 }}>
            <strong style={{ fontSize: 14, color: "#6ee7b7" }}>Start Your 5-Day Free Trial</strong>
            <p style={{ margin: 0, fontSize: 12, color: "#d1fae5" }}>Full access for 5 days. No UPI payment needed today.</p>
            <input style={inp} placeholder="Loft Name *" value={loftName} onChange={(e) => setLoftName(e.target.value)} disabled={Boolean(sentOtp)} required />
            <input type="email" style={inp} placeholder="Gmail Address *" value={email} onChange={(e) => setEmail(e.target.value)} disabled={Boolean(sentOtp)} required />
            {sentOtp && <input style={inp} placeholder="Enter 6-Digit Gmail OTP *" maxLength={6} value={userOtp} onChange={(e) => setUserOtp(e.target.value)} required />}
            <button type="submit" disabled={loading} style={btn}>{loading ? "Please wait..." : sentOtp ? "✅ Verify OTP & Start Free Trial" : "📩 Send Free Trial OTP"}</button>
            <button type="button" onClick={() => { setScreen("welcome"); setSentOtp(""); }} style={{ background: "none", border: "none", color: "#a7f3d0", fontSize: 12, cursor: "pointer" }}>← Back</button>
          </form>
        )}

        {screen === "login" && (
          <form onSubmit={sentOtp ? handleVerifyOtp : handleSendLoginOtp} style={{ display: "grid", gap: 10, textAlign: "left", background: "rgba(255,255,255,0.08)", padding: 16, borderRadius: 14 }}>
            <strong style={{ fontSize: 14, color: "#6ee7b7" }}>Sign In to Your Loft</strong>
            <input type="email" style={inp} placeholder="Registered Gmail Address *" value={email} onChange={(e) => setEmail(e.target.value)} disabled={Boolean(sentOtp)} required />
            {sentOtp && <input style={inp} placeholder="Enter 6-Digit Gmail OTP *" maxLength={6} value={userOtp} onChange={(e) => setUserOtp(e.target.value)} required />}
            <button type="submit" disabled={loading} style={btn}>{loading ? "Please wait..." : sentOtp ? "✅ Verify OTP & Enter Loft" : "📩 Send Login OTP"}</button>
            <button type="button" onClick={() => { setScreen("welcome"); setSentOtp(""); }} style={{ background: "none", border: "none", color: "#a7f3d0", fontSize: 12, cursor: "pointer" }}>← Back</button>
          </form>
        )}
      </div>
    </div>
  );
}
