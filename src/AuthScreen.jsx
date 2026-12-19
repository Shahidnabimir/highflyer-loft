import React, { useState, useEffect } from "react";
import emailjs from "@emailjs/browser";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, query, where, getDocs, doc, getDoc, setDoc, serverTimestamp, onSnapshot } from "firebase/firestore";
import PigeonLogo from "./PigeonLogo.jsx";

const ADMIN_EMAIL = "zoho5780@gmail.com";
const DEFAULT_UPI_ID = "shahidsoob5780@okhdfcbank";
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
  const [loftName, setLoftName] = useState("");
  const [email, setEmail] = useState("");
  const [utr, setUtr] = useState("");
  const [vipList, setVipList] = useState([]);
  const [upiId, setUpiId] = useState(DEFAULT_UPI_ID);
  const [copied, setCopied] = useState(false);
  const [sentOtp, setSentOtp] = useState("");
  const [userOtp, setUserOtp] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubVip = onSnapshot(doc(db, "settings", "vip_access"), (snap) => {
      setVipList(snap.exists() ? (snap.data().emails || []).map((m) => String(m).toLowerCase().trim()) : []);
    });
    const unsubPay = onSnapshot(doc(db, "settings", "payment"), (snap) => {
      if (snap.exists() && snap.data().upiId) {
        setUpiId(String(snap.data().upiId).trim());
      }
    });
    return () => {
      unsubVip();
      unsubPay();
    };
  }, [db]);

  const internalPass = (mail) => `HFLP_${btoa(mail).slice(0, 14)}_99#`;
  const cleanEmail = email.trim().toLowerCase();
  const isVipEmail = cleanEmail === ADMIN_EMAIL || vipList.includes(cleanEmail);

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!loftName.trim() || !cleanEmail.includes("@")) return alert("Enter your Loft Name and a valid Gmail address.");
    const cleanUtr = utr.replace(/\D/g, "");
    if (isFakeUtrPattern(cleanUtr)) return alert("❌ Enter a valid 12-digit UPI UTR after paying ₹45.");
    setLoading(true);
    try {
      const userSnap = await getDocs(query(collection(db, "users"), where("email", "==", cleanEmail)));
      if (!userSnap.empty) { setLoading(false); return alert("This Gmail is already registered! Tap Sign In."); }
      const usedSnap = await getDoc(doc(db, "used_utrs", cleanUtr));
      if (usedSnap.exists()) { setLoading(false); return alert("❌ Duplicate UTR! This 12-digit UTR was already submitted."); }

      await setDoc(doc(db, "used_utrs", cleanUtr), {
        email: cleanEmail, loftName: loftName.trim(), utr: cleanUtr, status: "pending", createdAt: serverTimestamp()
      });
      const note = `NEW ₹45 SIGNUP APPROVAL NEEDED\nLoft: ${loftName.trim()}\nGmail: ${cleanEmail}\nUTR: ${cleanUtr}`;
      emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { to_email: ADMIN_EMAIL, email: ADMIN_EMAIL, otp_code: note, otp: note, passcode: note, message: note }, { publicKey: EMAILJS_PUBLIC_KEY }).catch(() => {});
      setScreen("waiting");
    } catch (err) { alert(err?.message || "Could not submit signup."); }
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
      const pendingUtr = utrSnap.docs.find((d) => d.data().status === "pending");

      if (userSnap.empty && !approvedUtr && !isVipEmail) {
        setLoading(false);
        if (pendingUtr) return alert("⏳ Your ₹45 payment is still waiting for Admin approval. Please wait and try Sign In again after approval.");
        return alert("❌ Account not found! Tap 'Create New Account' and submit your ₹45 UTR first.");
      }

      const code = String(Math.floor(100000 + Math.random() * 900000));
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { to_email: cleanEmail, email: cleanEmail, otp_code: code, otp: code, passcode: code }, { publicKey: EMAILJS_PUBLIC_KEY });
      setSentOtp(code);
      alert(`6-digit OTP sent to ${cleanEmail}!`);
    } catch (err) { alert(err?.text || err?.message || "Failed to send OTP"); }
    setLoading(false);
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (userOtp.trim() !== sentOtp) return alert("Incorrect 6-digit OTP!");
    setLoading(true);
    try {
      window.localStorage.setItem("hflp_new_login", "1");
      const utrSnap = await getDocs(query(collection(db, "used_utrs"), where("email", "==", cleanEmail)));
      const approvedDoc = utrSnap.docs.find((d) => d.data().status === "approved");
      const approvedData = approvedDoc?.data();
      if (approvedData?.loftName) window.localStorage.setItem("hflp_name", approvedData.loftName);

      let cred;
      try { cred = await signInWithEmailAndPassword(auth, cleanEmail, internalPass(cleanEmail)); }
      catch { cred = await createUserWithEmailAndPassword(auth, cleanEmail, internalPass(cleanEmail)); }

      if (approvedData && cred?.user?.uid) {
        const expiryMs = approvedData.subscriptionExpiryMs || (Date.now() + 180 * 24 * 60 * 60 * 1000);
        await setDoc(doc(db, "users", cred.user.uid), {
          email: cleanEmail, loftName: approvedData.loftName || "", ownerName: approvedData.loftName || "",
          lastUtr: approvedData.utr || "", paymentStatus: "paid", subscriptionExpiryMs: expiryMs
        }, { merge: true }).catch(() => {});
      }
    } catch (err) { alert(err.message.replace("Firebase:", "").trim()); }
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
            <button type="button" onClick={() => { setScreen("login"); setSentOtp(""); }} style={btn}>🔑 Sign In to My Loft</button>
            <button type="button" onClick={() => setScreen("register")} style={{ ...btn, background: "rgba(255,255,255,0.12)", color: "#fff", border: "1.5px solid rgba(255,255,255,0.3)" }}>✨ Create New Account (₹45 / 6 Months)</button>
            <button type="button" onClick={() => { window.location.search = "?scores=1"; }} style={{ ...btn, background: "#1e3a8a", color: "#fff" }}>📊 View Live Tournament Scores</button>
          </div>
        )}

        {screen === "register" && (
          <form onSubmit={handleRegisterSubmit} style={{ display: "grid", gap: 10, textAlign: "left", background: "rgba(255,255,255,0.08)", padding: 16, borderRadius: 14 }}>
            <strong style={{ fontSize: 14, color: "#6ee7b7" }}>New Account Registration (₹45)</strong>
            <div style={{ background: "rgba(0,0,0,0.28)", border: "1px solid #10b981", borderRadius: 10, padding: 12, textAlign: "center" }}>
              <div style={{ fontSize: 12, color: "#d1fae5", marginBottom: 6 }}>
                Pay <strong>₹45</strong> via GPay / PhonePe / Paytm &amp; enter the 12-digit UTR below:
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: "#fff", letterSpacing: 0.4 }}>{upiId}</span>
                <button type="button" onClick={handleCopyUpi} style={{ background: "#10b981", color: "#022c22", border: "none", borderRadius: 6, padding: "4px 10px", fontSize: 11, fontWeight: 800, cursor: "pointer" }}>
                  {copied ? "✓ Copied" : "Copy UPI"}
                </button>
              </div>
              <a href={`upi://pay?pa=${encodeURIComponent(upiId)}&pn=HighFlyerLoft&am=45&cu=INR`} style={{ display: "inline-block", fontSize: 12, fontWeight: 700, color: "#34d399", textDecoration: "underline" }}>
                📲 Tap here to pay ₹45 directly in UPI App
              </a>
            </div>
            <input style={inp} placeholder="Loft Name *" value={loftName} onChange={(e) => setLoftName(e.target.value)} required />
            <input type="email" style={inp} placeholder="Gmail Address *" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input style={inp} placeholder="12-Digit UPI UTR Number *" maxLength={12} value={utr} onChange={(e) => setUtr(e.target.value)} required />
            <button type="submit" disabled={loading} style={btn}>{loading ? "Submitting..." : "Submit for Admin Approval"}</button>
            <button type="button" onClick={() => setScreen("welcome")} style={{ background: "none", border: "none", color: "#a7f3d0", fontSize: 12, cursor: "pointer" }}>← Back</button>
          </form>
        )}

        {screen === "waiting" && (
          <div style={{ background: "rgba(255,255,255,0.1)", padding: 18, borderRadius: 14, border: "1.5px solid #34d399" }}>
            <div style={{ fontSize: 32 }}>⏳</div>
            <h3 style={{ margin: "6px 0", color: "#6ee7b7" }}>Request Submitted!</h3>
            <p style={{ fontSize: 13, lineHeight: 1.5, color: "#ecfdf5" }}>Please wait for Admin approval of your ₹45 payment (UTR: <strong>{utr}</strong>). Once approved, tap <strong>Sign In</strong> below to receive your 6-digit OTP.</p>
            <button type="button" onClick={() => { setScreen("login"); setSentOtp(""); }} style={btn}>🔑 Go to Sign In</button>
          </div>
        )}

        {screen === "login" && (
          <form onSubmit={sentOtp ? handleVerifyOtp : handleSendLoginOtp} style={{ display: "grid", gap: 10, textAlign: "left", background: "rgba(255,255,255,0.08)", padding: 16, borderRadius: 14 }}>
            <strong style={{ fontSize: 14, color: "#6ee7b7" }}>Sign In (Approved Accounts)</strong>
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
