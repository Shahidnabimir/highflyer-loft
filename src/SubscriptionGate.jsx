import React, { useState, useMemo } from "react";
import emailjs from "@emailjs/browser";
import { getFirestore, doc, updateDoc } from "firebase/firestore";
import { s } from "./styles.js";
import PigeonLogo from "./PigeonLogo.jsx";

const YOUR_UPI_ID = "shahidsoob5780@okhdfcbank";
const YOUR_NAME = "Shahid Nabi Mir";
const ADMIN_EMAIL = "zoho5780@gmail.com";
const EMAILJS_SERVICE_ID = "service_s2m1xaf";
const EMAILJS_TEMPLATE_ID = "template_cbkwzvn";
const EMAILJS_PUBLIC_KEY = "f5-_hqgKBMHPvfz2L";

export default function SubscriptionGate({ user, userProfile, onLogout }) {
  const db = getFirestore();
  const [utr, setUtr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isPending = userProfile?.paymentStatus === "pending";
  const autoRef = useMemo(() => "HFLP" + Math.floor(100000 + Math.random() * 900000), []);
  const upiLink = `upi://pay?pa=${encodeURIComponent(YOUR_UPI_ID)}&pn=${encodeURIComponent(YOUR_NAME)}&am=45&cu=INR&tn=${encodeURIComponent(autoRef + " 6 Months")}`;

  const handleSubmitUtr = async (e) => {
    e.preventDefault();
    if (utr.trim().length < 6) return alert("Please enter a valid 12-digit UPI UTR / Transaction ID.");
    setSubmitting(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        paymentStatus: "pending", lastUtr: utr.trim(), paymentRef: autoRef, paymentSubmittedAt: new Date().toISOString()
      });
      const note = `NEW ₹45 PAYMENT (GATE)\nGmail: ${user.email}\nUTR: ${utr.trim()}\nRef: ${autoRef}`;
      emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { to_email: ADMIN_EMAIL, email: ADMIN_EMAIL, otp_code: note, otp: note, passcode: note }, { publicKey: EMAILJS_PUBLIC_KEY }).catch(() => {});
      alert("Payment submitted! Your 6-month (180 days) plan will unlock once verified.");
    } catch (err) { alert(err.message); }
    setSubmitting(false);
  };

  const handleRefreshAccess = async () => {
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    }
    window.location.reload(true);
  };

  return (
    <div style={s.authBg}>
      <div style={s.authCard}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 14 }}>
          <PigeonLogo size={72} />
          <span style={{ ...s.badge, marginTop: 10 }}>6 MONTHS (180 DAYS) MEMBERSHIP</span>
          <h2 style={{ margin: "8px 0 4px", color: "#0f172a" }}>₹45 / 6 Months</h2>
          <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>Account: <strong>{user.email}</strong></p>
        </div>

        {isPending ? (
          <div style={{ padding: 14, borderRadius: 10, background: "#fef3c7", border: "1px solid #f59e0b", textAlign: "center", marginBottom: 14 }}>
            <strong style={{ color: "#b45309", display: "block", marginBottom: 4 }}>Payment Verification Pending</strong>
            <span style={{ fontSize: 12, color: "#78350f" }}>UTR: <strong>{userProfile.lastUtr}</strong> submitted. Tap Refresh below once approved.</span>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10, marginBottom: 14 }}>
            <a href={upiLink} style={{ ...s.greenBtn, textAlign: "center", textDecoration: "none", display: "block", padding: 12 }}>Pay ₹45 via Any UPI App</a>
            <div style={{ padding: 10, borderRadius: 8, background: "#f8fafc", border: "1px solid #cbd5e1", textAlign: "center", fontSize: 12 }}>
              UPI ID: <strong style={{ color: "#064e3b", userSelect: "all" }}>{YOUR_UPI_ID}</strong>
            </div>
            <form onSubmit={handleSubmitUtr} style={s.col}>
              <label style={s.label}>Enter 12-Digit UPI UTR / Transaction ID after payment</label>
              <input type="text" placeholder="e.g. 432198765432" value={utr} onChange={(e) => setUtr(e.target.value)} required style={s.input} />
              <button type="submit" disabled={submitting} style={s.darkBtn}>{submitting ? "Submitting..." : "Submit Payment & Unlock 6 Months"}</button>
            </form>
          </div>
        )}

        <button type="button" onClick={handleRefreshAccess} style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #059669", background: "#ecfdf5", color: "#064e3b", fontWeight: 700, fontSize: 13, cursor: "pointer", marginBottom: 8 }}>
          Already Approved / Free Access? Tap to Refresh
        </button>
        <button type="button" onClick={onLogout} style={{ ...s.linkBtn, width: "100%", textAlign: "center", fontSize: 12 }}>Logout ({user.email})</button>
      </div>
    </div>
  );
}
