import React, { useState, useEffect } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail
} from "firebase/auth";
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  onSnapshot
} from "firebase/firestore";
import PigeonLogo from "./PigeonLogo.jsx";

const ADMIN_EMAIL = "zoho5780@gmail.com";

export default function AuthScreen({ auth }) {
  const db = getFirestore();
  const [screen, setScreen] = useState("welcome");
  const [loftName, setLoftName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [vipList, setVipList] = useState([]);
  const [freeTrialEnabled, setFreeTrialEnabled] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubVip = onSnapshot(doc(db, "settings", "vip_access"), (snap) => {
      setVipList(
        snap.exists()
          ? (snap.data().emails || []).map((m) => String(m).toLowerCase().trim())
          : []
      );
    });
    const unsubConfig = onSnapshot(doc(db, "settings", "app_config"), (snap) => {
      if (snap.exists() && typeof snap.data().freeTrialEnabled === "boolean") {
        setFreeTrialEnabled(snap.data().freeTrialEnabled);
      } else {
        setFreeTrialEnabled(true);
      }
    });
    return () => {
      unsubVip();
      unsubConfig();
    };
  }, [db]);

  const cleanEmail = email.trim().toLowerCase();
  const isVipEmail = cleanEmail === ADMIN_EMAIL || vipList.includes(cleanEmail);

  const resetFields = (nextScreen) => {
    setPassword("");
    setConfirmPassword("");
    setShowPass(false);
    setScreen(nextScreen);
  };

  const syncUserProfile = async (user, customLoftName = "") => {
    if (!user?.uid) return;
    window.localStorage.setItem("hflp_new_login", "1");

    const userRef = doc(db, "users", user.uid);
    const existingUserDoc = await getDoc(userRef);

    const utrSnap = await getDocs(
      query(collection(db, "used_utrs"), where("email", "==", cleanEmail))
    );
    const approvedDoc = utrSnap.docs.find((d) => d.data().status === "approved");
    const approvedData = approvedDoc?.data();

    if (approvedData) {
      if (approvedData.loftName) {
        window.localStorage.setItem("hflp_name", approvedData.loftName);
      }
      const expiryMs =
        approvedData.subscriptionExpiryMs ||
        Date.now() + 180 * 24 * 60 * 60 * 1000;

      await setDoc(
        userRef,
        {
          email: cleanEmail,
          loftName: approvedData.loftName || existingUserDoc.data()?.loftName || "",
          ownerName: approvedData.loftName || existingUserDoc.data()?.ownerName || "",
          lastUtr: approvedData.utr || "",
          paymentStatus: "paid",
          subscriptionExpiryMs: expiryMs
        },
        { merge: true }
      ).catch(() => {});
    } else if (!existingUserDoc.exists()) {
      const cleanLoft = customLoftName.trim() || "My Loft";
      window.localStorage.setItem("hflp_name", cleanLoft);
      const fiveDaysExpiryMs = Date.now() + 5 * 24 * 60 * 60 * 1000;

      await setDoc(userRef, {
        email: cleanEmail,
        loftName: cleanLoft,
        ownerName: cleanLoft,
        paymentStatus: isVipEmail ? "paid" : freeTrialEnabled ? "trial" : "unpaid",
        subscriptionExpiryMs: isVipEmail
          ? Date.now() + 3650 * 24 * 60 * 60 * 1000
          : freeTrialEnabled
          ? fiveDaysExpiryMs
          : 0,
        createdAt: serverTimestamp()
      });
    } else {
      const savedLoft = existingUserDoc.data()?.loftName;
      if (savedLoft) window.localStorage.setItem("hflp_name", savedLoft);
    }
  };


    const handleRegister = async (e) => {
    e.preventDefault();
    if (!loftName.trim() || !cleanEmail.includes("@")) {
      return alert("Enter your Loft Name and a valid Gmail address.");
    }
    const [localPart, domainPart] = cleanEmail.split("@");
    if (localPart.includes("+") || (domainPart === "gmail.com" && localPart.includes("."))) {
      return alert("Please enter a standard Gmail address without '+' or extra dots.");
    }
    if (password.length < 6) {
      return alert("Password must be at least 6 characters long.");
    }
    if (password !== confirmPassword) {
      return alert("Passwords do not match! Please re-enter carefully.");
    }

    setLoading(true);
    try {
      const userSnap = await getDocs(
        query(collection(db, "users"), where("email", "==", cleanEmail))
      );
      if (!userSnap.empty) {
        setLoading(false);
        return alert(
          "This Gmail is already registered! Tap 'Sign In to My Loft' instead."
        );
      }

      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await syncUserProfile(cred.user, loftName);
    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        alert(
          "This Gmail already has an account! Go to 'Sign In to My Loft' and tap 'Forgot Password?' to set your password."
        );
      } else {
        alert(err.message.replace("Firebase:", "").trim());
      }
    }
    setLoading(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!cleanEmail.includes("@")) return alert("Enter a valid Gmail address.");
    if (!password) return alert("Enter your password.");

    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      await syncUserProfile(cred.user);
    } catch (err) {
      if (
        err.code === "auth/wrong-password" ||
        err.code === "auth/invalid-credential"
      ) {
        alert(
          "Wrong password! If you used OTP previously, tap 'Forgot Password?' below to set your new password."
        );
      } else if (err.code === "auth/user-not-found") {
        alert(
          "Account not found! Create a new loft account first."
        );
      } else {
        alert(err.message.replace("Firebase:", "").trim());
      }
    }
    setLoading(false);
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!cleanEmail.includes("@")) {
      return alert("Enter your registered Gmail address first.");
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      alert(
        `Password reset link sent to ${cleanEmail}!\n\nCheck your Inbox (and Spam folder), click the link to set your new password, then come back and Sign In.`
      );
      resetFields("login");
    } catch (err) {
      if (err.code === "auth/user-not-found") {
        alert("No account found with this Gmail address.");
      } else {
        alert(err.message.replace("Firebase:", "").trim());
      }
    }
    setLoading(false);
  };

  const inp = {
    width: "100%",
    padding: "11px 14px",
    borderRadius: 12,
    border: "none",
    background: "#e8f0ea",
    color: "#0f172a",
    fontSize: 13,
    boxSizing: "border-box"
  };

  const btn = {
    width: "100%",
    padding: "12px",
    borderRadius: 14,
    border: "none",
    background: "#10b981",
    color: "#022c22",
    fontWeight: 800,
    fontSize: 14,
    cursor: "pointer"
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(170deg, #022c22 0%, #064e3b 48%, #0f172a 100%)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "24px 18px",
        color: "#fff",
        boxSizing: "border-box"
      }}
    >
      <div style={{ maxWidth: 380, width: "100%", margin: "0 auto", textAlign: "center" }}>
        <div
          style={{
            display: "inline-flex",
            padding: 6,
            borderRadius: "50%",
            background: "rgba(52,211,153,0.18)",
            border: "2px solid #34d399"
          }}
        >
          <PigeonLogo size={74} />
        </div>
        <h2 style={{ margin: "10px 0 4px", fontSize: 22, fontWeight: 900 }}>
          High-Flyer Loft
        </h2>
        <p style={{ margin: "0 0 18px", fontSize: 12, color: "#a7f3d0" }}>
          Live Kabootar Baazi Scoreboard &amp; Loft Manager
        </p>

        {screen === "welcome" && (
          <div style={{ display: "grid", gap: 10 }}>
            <button type="button" onClick={() => resetFields("register")} style={btn}>
              {freeTrialEnabled ? "✨ Start 5-Day Free Trial (No Payment)" : "✨ Create New Loft Account"}
            </button>
            <button
              type="button"
              onClick={() => resetFields("login")}
              style={{
                ...btn,
                background: "rgba(255,255,255,0.12)",
                color: "#fff",
                border: "1.5px solid rgba(255,255,255,0.3)"
              }}
            >
              🔑 Sign In to My Loft
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.search = "?scores=1";
              }}
              style={{ ...btn, background: "#1e3a8a", color: "#fff" }}
            >
              📊 View Live Tournament Scores
            </button>
          </div>
        )}


                {screen === "register" && (
          <form
            onSubmit={handleRegister}
            style={{
              display: "grid",
              gap: 10,
              textAlign: "left",
              background: "rgba(255,255,255,0.08)",
              padding: 16,
              borderRadius: 14
            }}
          >
            <strong style={{ fontSize: 14, color: "#6ee7b7" }}>
              {freeTrialEnabled ? "Start Your 5-Day Free Trial" : "Create Your Loft Account"}
            </strong>
            <p style={{ margin: 0, fontSize: 12, color: "#d1fae5" }}>
              {freeTrialEnabled
                ? "Full access for 5 days. No UPI payment needed today."
                : "Register your loft to manage birds and join live tournaments."}
            </p>
            <input
              style={inp}
              placeholder="Loft Name *"
              value={loftName}
              onChange={(e) => setLoftName(e.target.value)}
              required
            />
            <input
              type="email"
              style={inp}
              placeholder="Gmail Address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type={showPass ? "text" : "password"}
              style={inp}
              placeholder="Create Password (min 6 chars) *"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <input
              type={showPass ? "text" : "password"}
              style={inp}
              placeholder="Confirm Password *"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 12,
                color: "#d1fae5",
                cursor: "pointer"
              }}
            >
              <input
                type="checkbox"
                checked={showPass}
                onChange={(e) => setShowPass(e.target.checked)}
              />
              Show Password
            </label>
            <button type="submit" disabled={loading} style={btn}>
              {loading
                ? "Creating Loft..."
                : freeTrialEnabled
                ? "✅ Create Account & Start Trial"
                : "✅ Create Account"}
            </button>
            <button
              type="button"
              onClick={() => resetFields("welcome")}
              style={{
                background: "none",
                border: "none",
                color: "#a7f3d0",
                fontSize: 12,
                cursor: "pointer"
              }}
            >
              ← Back
            </button>
          </form>
        )}

        {screen === "login" && (
          <form
            onSubmit={handleLogin}
            style={{
              display: "grid",
              gap: 10,
              textAlign: "left",
              background: "rgba(255,255,255,0.08)",
              padding: 16,
              borderRadius: 14
            }}
          >
            <strong style={{ fontSize: 14, color: "#6ee7b7" }}>
              Sign In to Your Loft
            </strong>
            <input
              type="email"
              style={inp}
              placeholder="Registered Gmail Address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type={showPass ? "text" : "password"}
              style={inp}
              placeholder="Enter Password *"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 12
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  color: "#d1fae5",
                  cursor: "pointer"
                }}
              >
                <input
                  type="checkbox"
                  checked={showPass}
                  onChange={(e) => setShowPass(e.target.checked)}
                />
                Show Password
              </label>
              <button
                type="button"
                onClick={() => resetFields("forgot")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#6ee7b7",
                  fontSize: 12,
                  textDecoration: "underline",
                  cursor: "pointer",
                  padding: 0
                }}
              >
                Forgot Password?
              </button>
            </div>
            <button type="submit" disabled={loading} style={btn}>
              {loading ? "Signing In..." : "🔑 Enter Loft"}
            </button>
            <button
              type="button"
              onClick={() => resetFields("welcome")}
              style={{
                background: "none",
                border: "none",
                color: "#a7f3d0",
                fontSize: 12,
                cursor: "pointer"
              }}
            >
              ← Back
            </button>
          </form>
        )}

        {screen === "forgot" && (
          <form
            onSubmit={handleForgotPassword}
            style={{
              display: "grid",
              gap: 10,
              textAlign: "left",
              background: "rgba(255,255,255,0.08)",
              padding: 16,
              borderRadius: 14
            }}
          >
            <strong style={{ fontSize: 14, color: "#6ee7b7" }}>
              Reset Your Password
            </strong>
            <p style={{ margin: 0, fontSize: 12, color: "#d1fae5" }}>
              Enter your registered Gmail address and we will send you a link to set a new password.
            </p>
            <input
              type="email"
              style={inp}
              placeholder="Registered Gmail Address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button type="submit" disabled={loading} style={btn}>
              {loading ? "Sending Link..." : "📩 Send Password Reset Link"}
            </button>
            <button
              type="button"
              onClick={() => resetFields("login")}
              style={{
                background: "none",
                border: "none",
                color: "#a7f3d0",
                fontSize: 12,
                cursor: "pointer"
              }}
            >
              ← Back to Sign In
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
