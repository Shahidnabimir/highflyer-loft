import React, { useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";
import { s } from "./styles.js";
import PigeonLogo from "./PigeonLogo.jsx";

const EMAILJS_SERVICE_ID = "service_s2m1xaf";
const EMAILJS_TEMPLATE_ID = "template_cbkwzvn";
const EMAILJS_PUBLIC_KEY = "f5-_hqgKBMHPvfz2L";

export default function AuthScreen({ auth }) {
  const [method, setMethod] = useState("email");
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [phone, setPhone] = useState("+91");
  const [confirmObj, setConfirmObj] = useState(null);

  const handleSendEmailOtp = async (e) => {
    e.preventDefault();
    if (!email || password.length < 6) return alert("Enter valid email and password (min 6 chars).");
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
      if (!res.ok) throw new Error("Failed to send OTP.");
      setGeneratedOtp(code);
      setOtpSent(true);
      alert("OTP sent to " + email);
    } catch (err) { alert(err.message); }
    setSending(false);
  };

  const handleCompleteSignUp = async (e) => {
    e.preventDefault();
    if (enteredOtp.trim() !== generatedOtp) return alert("Wrong OTP!");
    try { await createUserWithEmailAndPassword(auth, email.trim(), password); }
    catch (err) { alert(err.message); }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    try { await signInWithEmailAndPassword(auth, email.trim(), password); }
    catch (err) { alert(err.message); }
  };

  const handleSendPhoneOtp = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      if (!window.recaptchaVerifier) window.recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", { size: "invisible" });
      setConfirmObj(await signInWithPhoneNumber(auth, phone.trim(), window.recaptchaVerifier));
      alert("SMS OTP Sent!");
    } catch (err) { alert(err.message); }
    setSending(false);
  };

  return (
    <div style={s.authBg}>
      <div style={s.authCard}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 14 }}>
          <PigeonLogo size={76} />
          <span style={{ ...s.badge, marginTop: 10 }}>HIGH-FLYER LOFT PRO</span>
          <h2 style={{ margin: "8px 0 2px", color: "#0f172a" }}>{isSignUp ? "Create Loft Account" : "Loft Owner Login"}</h2>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button type="button" onClick={() => { setMethod("email"); setOtpSent(false); }} style={method === "email" ? { ...s.darkBtn, flex: 1, padding: 10 } : { ...s.logoutBtn, flex: 1, color: "#0f172a", borderColor: "#cbd5e1" }}>Email</button>
          <button type="button" onClick={() => setMethod("phone")} style={method === "phone" ? { ...s.darkBtn, flex: 1, padding: 10 } : { ...s.logoutBtn, flex: 1, color: "#0f172a", borderColor: "#cbd5e1" }}>Phone SMS</button>
        </div>

        {method === "email" ? (
          isSignUp ? (
            !otpSent ? (
              <form onSubmit={handleSendEmailOtp} style={s.col}>
                <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
                <input type="password" placeholder="Create Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required style={s.input} />
                <button type="submit" disabled={sending} style={s.greenBtn}>{sending ? "Sending OTP..." : "Send OTP to Email"}</button>
              </form>
            ) : (
              <form onSubmit={handleCompleteSignUp} style={s.col}>
                <input type="text" placeholder="Enter 6-Digit OTP" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value)} required style={s.input} />
                <button type="submit" style={s.greenBtn}>Verify & Complete Sign Up</button>
              </form>
            )
          ) : (
            <form onSubmit={handleEmailLogin} style={s.col}>
              <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
              <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={s.input} />
              <button type="submit" style={s.greenBtn}>Login</button>
            </form>
          )
        ) : (
          !confirmObj ? (
            <form onSubmit={handleSendPhoneOtp} style={s.col}>
              <input type="tel" placeholder="+919876543210" value={phone} onChange={(e) => setPhone(e.target.value)} required style={s.input} />
              <div id="recaptcha-container"></div>
              <button type="submit" disabled={sending} style={s.greenBtn}>{sending ? "Sending..." : "Send SMS OTP"}</button>
            </form>
          ) : (
            <form onSubmit={async (e) => { e.preventDefault(); try { await confirmObj.confirm(enteredOtp.trim()); } catch (err) { alert(err.message); } }} style={s.col}>
              <input type="text" placeholder="Enter SMS OTP" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value)} required style={s.input} />
              <button type="submit" style={s.greenBtn}>Verify & Login</button>
            </form>
          )
        )}

        {method === "email" && (
          <p style={{ marginTop: 14, fontSize: 13, textAlign: "center" }}>
            <button type="button" onClick={() => { setIsSignUp(!isSignUp); setOtpSent(false); }} style={s.linkBtn}>
              {isSignUp ? "Already have an account? Login" : "New user? Sign Up with OTP"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
