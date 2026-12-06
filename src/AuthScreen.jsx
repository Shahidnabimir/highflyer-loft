import React, { useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updatePassword } from "firebase/auth";
import { s } from "./styles.js";
import PigeonLogo from "./PigeonLogo.jsx";

const EMAILJS_SERVICE_ID = "service_s2m1xaf";
const EMAILJS_TEMPLATE_ID = "template_cbkwzvn";
const EMAILJS_PUBLIC_KEY = "f5-_hqgKBMHPvfz2L";

export default function AuthScreen({ auth }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [needsOldPass, setNeedsOldPass] = useState(false);
  const [oldPass, setOldPass] = useState("");

  const getAutoKey = (mail) => "HFLP#" + btoa(mail).slice(0, 16) + "!99";

  const handleSendOtp = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return alert("Please enter a valid Gmail address.");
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
          template_params: { to_email: cleanEmail, otp_code: code }
        })
      });
      if (!res.ok) throw new Error("Failed to send OTP.");
      setGeneratedOtp(code);
      setOtpSent(true);
      alert("6-Digit OTP sent to " + cleanEmail);
    } catch (err) {
      alert(err.message);
    }
    setSending(false);
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (enteredOtp.trim() !== generatedOtp) {
      return alert("Wrong OTP! Please check your Gmail.");
    }

    setVerifying(true);
    const cleanEmail = email.trim().toLowerCase();
    const autoSecret = getAutoKey(cleanEmail);

    try {
      await signInWithEmailAndPassword(auth, cleanEmail, autoSecret);
    } catch {
      try {
        await createUserWithEmailAndPassword(auth, cleanEmail, autoSecret);
      } catch (createErr) {
        if (createErr.code === "auth/email-already-in-use") {
          setNeedsOldPass(true);
        } else {
          alert(createErr.message);
        }
      }
    }
    setVerifying(false);
  };

  const handleLinkOldAccount = async (e) => {
    e.preventDefault();
    setVerifying(true);
    const cleanEmail = email.trim().toLowerCase();
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, oldPass);
      await updatePassword(cred.user, getAutoKey(cleanEmail));
    } catch {
      alert("Incorrect previous password.");
    }
    setVerifying(false);
  };


  const tabBtnStyle = (active) => ({
    flex: 1,
    padding: "10px 8px",
    borderRadius: 8,
    border: active ? "2px solid #059669" : "1px solid #cbd5e1",
    background: active ? "#059669" : "#f8fafc",
    color: active ? "#fff" : "#0f172a",
    fontWeight: 700,
    fontSize: 13,
    cursor: "pointer",
    userSelect: "none",
    WebkitUserSelect: "none",
    touchAction: "manipulation"
  });

  return (
    <div style={s.authBg}>
      <div style={s.authCard}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 14 }}>
          <PigeonLogo size={76} />
          <span style={{ ...s.badge, marginTop: 10 }}>HIGH-FLYER LOFT PRO</span>
          <h2 style={{ margin: "8px 0 4px", color: "#0f172a", userSelect: "none" }}>
            {isSignUp ? "Create New Account" : "Loft Owner Login"}
          </h2>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            onClick={() => { setIsSignUp(false); setOtpSent(false); setEnteredOtp(""); }}
            style={tabBtnStyle(!isSignUp)}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => { setIsSignUp(true); setOtpSent(false); setEnteredOtp(""); }}
            style={tabBtnStyle(isSignUp)}
          >
            New User Sign Up
          </button>
        </div>

        {needsOldPass ? (
          <form onSubmit={handleLinkOldAccount} style={s.col}>
            <label style={s.label}>Enter your previous password once to link OTP login:</label>
            <input type="password" placeholder="Previous Password" value={oldPass} onChange={(e) => setOldPass(e.target.value)} required style={s.input} />
            <button type="submit" disabled={verifying} style={s.greenBtn}>
              {verifying ? "Linking..." : "Link & Enter"}
            </button>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleSendOtp} style={s.col}>
            <p style={{ margin: "0 0 6px", fontSize: 12, color: "#64748b", textAlign: "center" }}>
              {isSignUp
                ? "Verify your Gmail with OTP, then activate your ₹100 / 365-day plan."
                : "Enter your registered Gmail to receive a 6-digit login code."}
            </p>
            <input type="email" placeholder="Enter Your Gmail Address" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
            <button type="submit" disabled={sending} style={{ ...s.greenBtn, userSelect: "none" }}>
              {sending ? "Sending 6-Digit OTP..." : isSignUp ? "Send Sign Up OTP" : "Send Login OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} style={s.col}>
            <label style={s.label}>Enter 6-Digit OTP sent to {email}</label>
            <input type="text" placeholder="Enter 6-Digit OTP" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value)} required style={s.input} />
            <button type="submit" disabled={verifying} style={{ ...s.greenBtn, userSelect: "none" }}>
              {verifying ? "Verifying..." : isSignUp ? "Verify OTP & Continue to Payment" : "Verify OTP & Login"}
            </button>
            <button type="button" onClick={() => { setOtpSent(false); setEnteredOtp(""); }} style={{ ...s.linkBtn, userSelect: "none" }}>
              Change Gmail Address
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
