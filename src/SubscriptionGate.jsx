import React, { useState, useMemo } from "react";
import emailjs from "@emailjs/browser";
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, serverTimestamp } from "firebase/firestore";
import { s } from "./styles.js";
import PigeonLogo from "./PigeonLogo.jsx";

const YOUR_UPI_ID = "shahidsoob5780@okhdfcbank";
const YOUR_NAME = "Shahid Nabi Mir";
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

export default function SubscriptionGate({ user, userProfile, onLogout }) {
  const db = getFirestore();
  const [utr, setUtr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const isPending = userProfile?.paymentStatus === "pending";
  const isRejected = userProfile?.paymentStatus === "rejected";
  const autoRef = useMemo(() => "HFLP" + Math.floor(100000 + Math.random() * 900000), []);

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(YOUR_UPI_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSubmitUtr = async (e) => {
    e.preventDefault();
    const cleanUtr = utr.replace(/\D/g, "");
    if (isFakeUtrPattern(cleanUtr)) {
      return alert("❌ Invalid or fake 12-digit UTR! Pay ₹45 via GPay/PhonePe and enter the real 12-digit UPI UTR.");
    }
    setSubmitting(true);
    try {
      const usedSnap = await getDoc(doc(db, "used_utrs", cleanUtr));
      const dupSnap = await getDocs(query(collection(db, "users"), where("lastUtr", "==", cleanUtr)));
      const usedByOther = dupSnap.docs.some((d) => d.id !== user.uid);
      if (usedSnap.exists() || usedByOther) {
        setSubmitting(false);
        return alert("❌ Duplicate UTR! This 12-digit UTR has already been used.");
      }

      await setDoc(doc(db, "used_utrs", cleanUtr), {
        email: user.email,
        uid: user.uid,
        loftName: userProfile?.loftName || "",
        utr: cleanUtr,
        status: "pending",
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, "users", user.uid), {
        paymentStatus: "pending",
        lastUtr: cleanUtr,
        paymentRef: autoRef,
        paymentSubmittedAt: new Date().toISOString()
      });

      const note = `NEW ₹45 PAYMENT (GATE)\nGmail: ${user.email}\nUTR: ${cleanUtr}\nRef: ${autoRef}\nVerify in GPay before approving!`;
      emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { to_email: ADMIN_EMAIL, email: ADMIN_EMAIL, otp_code: note, otp: note, passcode: note, message: note }, { publicKey: EMAILJS_PUBLIC_KEY }).catch(() => {});
      alert("✅ Payment submitted! Your 6-month (180 days) plan will unlock once verified.");
    } catch (err) {
      alert(err.message);
    }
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

        {userProfile?.paymentStatus === "trial" && (
          <div style={{ padding: 10, borderRadius: 10, background: "#fef3c7", border: "1px solid #f59e0b", textAlign: "center", marginBottom: 12, fontSize: 12, color: "#92400e" }}>
            <strong>⏳ Your 5-Day Free Trial Has Ended</strong><br />
            Your loft &amp; pigeon data is safely saved. Pay ₹45 below to unlock 6 months of access.
          </div>
        )}

        {isRejected && (
          <div style={{ padding: 12, borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", textAlign: "center", marginBottom: 12, fontSize: 12, color: "#991b1b" }}>
            <strong>❌ Previous UTR Rejected:</strong> Payment of ₹45 was not received in Admin's GPay for UTR <strong>{userProfile.lastUtr}</strong>. Please pay ₹45 and enter a valid UTR below.
          </div>
        )}

        {isPending ? (
          <div style={{ padding: 14, borderRadius: 10, background: "#fef3c7", border: "1px solid #f59e0b", textAlign: "center", marginBottom: 14 }}>
            <strong style={{ color: "#b45309", display: "block", marginBottom: 4 }}>Payment Verification Pending</strong>
            <span style={{ fontSize: 12, color: "#78350f" }}>UTR: <strong>{userProfile.lastUtr}</strong> submitted. Tap Refresh below once approved.</span>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10, marginBottom: 14 }}>
            <div style={{ padding: 12, borderRadius: 10, background: "#f0fdf4", border: "1px solid #86efac", textAlign: "center", fontSize: 12, color: "#064e3b" }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>Step 1: Send ₹45 via GPay / PhonePe / mPay</div>
              <div style={{ fontSize: 11, color: "#334155", marginBottom: 6 }}>Receiver: <strong>{YOUR_NAME}</strong></div>
              <div style={{ padding: "8px", background: "#fff", borderRadius: 6, border: "1px dashed #16a34a", fontWeight: 800, fontSize: 14, userSelect: "all" }}>
                {YOUR_UPI_ID}
              </div>
              <button type="button" onClick={handleCopyUpi} style={{ ...s.greenBtn, marginTop: 8, padding: "8px 12px", fontSize: 12 }}>
                {copied ? "✅ UPI ID Copied!" : "📋 Copy UPI ID"}
              </button>
            </div>

            <form onSubmit={handleSubmitUtr} style={s.col}>
              <label style={s.label}>Step 2: Enter 12-Digit UPI UTR / Ref No. *</label>
              <input type="text" maxLength={12} placeholder="e.g. 432198765432" value={utr} onChange={(e) => setUtr(e.target.value)} required style={s.input} />
              <button type="submit" disabled={submitting} style={s.darkBtn}>{submitting ? "Submitting..." : "Submit UTR & Unlock 6 Months"}</button>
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
