import React, { useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { s } from "./styles.js";
import PigeonLogo from "./PigeonLogo.jsx";

const EMAILJS_SERVICE_ID = "service_s2m1xaf";
const EMAILJS_TEMPLATE_ID = "template_cbkwzvn";
const EMAILJS_PUBLIC_KEY = "f5-_hqgKBMHPvfz2L";

export default function AuthScreen({ auth }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSendEmailOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) return alert("Please enter your email address.");
    if (password.length < 6) return alert("Password must be at least 6 characters.");
    if (password !== confirmPassword) return alert("Password and Confirm Password do not match!");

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
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to send OTP");
      }


        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: { to_email: email.trim(), otp_code: code }
        })
      });
      if (!res.ok) throw new Error("Failed to send OTP. Check your EmailJS keys.");
      setGeneratedOtp(code);
      setOtpSent(true);
      alert("6-Digit OTP sent to " + email);
    } catch (err) {
      alert(err.message);
    }
    setSending(false);
  };

  const handleCompleteSignUp = async (e) => {
    e.preventDefault();
    if (enteredOtp.trim() !== generatedOtp) return alert("Wrong OTP! Please check your email.");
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

  return (
    <div style={s.authBg}>
      <div style={s.authCard}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 16 }}>
          <PigeonLogo size={76} />
          <span style={{ ...s.badge, marginTop: 10 }}>HIGH-FLYER LOFT PRO</span>
          <h2 style={{ margin: "8px 0 2px", color: "#0f172a" }}>{isSignUp ? "Create Loft Account" : "Loft Owner Login"}</h2>
        </div>

        {isSignUp ? (
          !otpSent ? (
            <form onSubmit={handleSendEmailOtp} style={s.col}>
              <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
              <input type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required style={s.input} />
              <input type="password" placeholder="Confirm Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required style={s.input} />
              <button type="submit" disabled={sending} style={s.greenBtn}>{sending ? "Sending OTP..." : "Send OTP"}</button>
            </form>
          ) : (
            <form onSubmit={handleCompleteSignUp} style={s.col}>
              <label style={s.label}>Enter 6-Digit OTP sent to {email}</label>
              <input type="text" placeholder="Enter 6-Digit OTP" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value)} required style={s.input} />
              <button type="submit" style={s.greenBtn}>Verify OTP & Sign Up</button>
              <button type="button" onClick={() => setOtpSent(false)} style={s.linkBtn}>Back / Edit Details</button>
            </form>
          )
        ) : (
          <form onSubmit={handleEmailLogin} style={s.col}>
            <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={s.input} />
            <button type="submit" style={s.greenBtn}>Login</button>
          </form>
        )}

        <p style={{ marginTop: 16, fontSize: 13, textAlign: "center" }}>
          <button
            type="button"
            onClick={() => { setIsSignUp(!isSignUp); setOtpSent(false); setConfirmPassword(""); }}
            style={s.linkBtn}
          >
            {isSignUp ? "Already have an account? Login" : "New user? Sign Up"}
          </button>
        </p>
      </div>
    </div>
  );
}
