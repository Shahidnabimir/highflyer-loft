import React, { useState, useEffect } from "react";
import { getFirestore, doc, setDoc, updateDoc, deleteDoc, collection, onSnapshot, query, where, getDocs } from "firebase/firestore";
import { getAuth, signOut } from "firebase/auth";
import { s } from "./styles.js";
import AdminVipBox from "./AdminVipBox.jsx";
import AdminOrganiserBox from "./AdminOrganiserBox.jsx";

export default function AdminDashboard({ user, userProfile, onLogout, appVersion = "2.3", onCheckUpdate, daysRemaining = 0 }) {
  const db = getFirestore();
  const [ownerName, setOwnerName] = useState("");
  const [loftName, setLoftName] = useState("");
  const [clubCity, setClubCity] = useState("");
  const [saving, setSaving] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [pendingUtrs, setPendingUtrs] = useState([]);
  const [freeEmail, setFreeEmail] = useState("");
  const [granting, setGranting] = useState(false);
  const [freeTrialEnabled, setFreeTrialEnabled] = useState(true);
  const [togglingTrial, setTogglingTrial] = useState(false);

  const isAdmin = userProfile?.role === "admin" || (user?.email || "").toLowerCase() === "zoho5780@gmail.com";
  const isProfileLocked = Boolean(userProfile?.profileLocked);

  useEffect(() => {
    if (userProfile) {
      setOwnerName(userProfile.ownerName || "");
      setLoftName(userProfile.loftName || "");
      setClubCity(userProfile.clubCity || "");
    }
  }, [userProfile]);

  useEffect(() => {
    if (!isAdmin) return;
    return onSnapshot(doc(db, "settings", "app_config"), (snap) => {
      if (snap.exists() && typeof snap.data().freeTrialEnabled === "boolean") {
        setFreeTrialEnabled(snap.data().freeTrialEnabled);
      } else {
        setFreeTrialEnabled(true);
      }
    });
  }, [db, isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    return onSnapshot(collection(db, "users"), (snap) => {
      setAllUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [db, isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    return onSnapshot(query(collection(db, "used_utrs"), where("status", "==", "pending")), (snap) => {
      setPendingUtrs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [db, isAdmin]);

  const handleToggleFreeTrial = async () => {
    const nextState = !freeTrialEnabled;
    const confirmMsg = nextState
      ? "Turn ON 5-Day Free Trial for all new signups?"
      : "Cancel 5-Day Free Trial? New users will be required to pay ₹45 before entering the app.";
    if (!window.confirm(confirmMsg)) return;
    setTogglingTrial(true);
    try {
      await setDoc(doc(db, "settings", "app_config"), { freeTrialEnabled: nextState }, { merge: true });
    } catch (err) {
      alert(err.message);
    }
    setTogglingTrial(false);
  };

  const handleGrantFreeAccess = async (e) => {
    e.preventDefault();
    const cleanMail = freeEmail.trim().toLowerCase();
    if (!cleanMail) return;
    setGranting(true);
    try {
      const snap = await getDocs(query(collection(db, "users"), where("email", "==", cleanMail)));
      if (snap.empty) {
        alert("User hasn't logged in yet—use 'Free VIP Gmail Access' above to pre-approve them!");
      } else {
        const expiryMs = Date.now() + 180 * 24 * 60 * 60 * 1000;
        for (const d of snap.docs) {
          await updateDoc(doc(db, "users", d.id), { paymentStatus: "free_admin_gift", subscriptionExpiry: new Date(expiryMs).toISOString(), subscriptionExpiryMs: expiryMs });
        }
        alert(`Done! ${cleanMail} now has FREE access for 6 Months (180 days).`);
        setFreeEmail("");
      }
    } catch (err) { alert(err.message); }
    setGranting(false);
  };

  const handleApprove180Days = async (item) => {
    const expiryMs = Date.now() + 180 * 24 * 60 * 60 * 1000;
    if (item.isPreSignup) {
      await updateDoc(doc(db, "used_utrs", item.id), { status: "approved", subscriptionExpiryMs: expiryMs });
    } else {
      await updateDoc(doc(db, "users", item.id), { paymentStatus: "paid", subscriptionExpiry: new Date(expiryMs).toISOString(), subscriptionExpiryMs: expiryMs });
      if (item.lastUtr) await updateDoc(doc(db, "used_utrs", String(item.lastUtr)), { status: "approved", subscriptionExpiryMs: expiryMs }).catch(() => {});
    }
    alert(`Approved 180-day plan for ${item.email}! Their account is now unlocked.`);
  };

  const handleRejectFakeUtr = async (item) => {
    if (!window.confirm(`Reject UTR ${item.lastUtr || item.id} for ${item.email}?`)) return;
    if (item.isPreSignup) {
      await deleteDoc(doc(db, "used_utrs", item.id));
    } else {
      await updateDoc(doc(db, "users", item.id), { paymentStatus: "rejected" });
      if (item.lastUtr) await deleteDoc(doc(db, "used_utrs", String(item.lastUtr))).catch(() => {});
    }
    alert(`Rejected UTR for ${item.email}.`);
  };


    const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user?.uid || isProfileLocked) return;
    if (!ownerName.trim() || !loftName.trim() || !clubCity.trim()) {
      return alert("Please fill Loft Owner Name, Loft Name, and Club / City before locking your profile.");
    }
    if (!window.confirm("Save and permanently lock your Loft Profile? It cannot be changed later.")) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        ownerName: ownerName.trim(),
        loftName: loftName.trim(),
        clubCity: clubCity.trim(),
        profileLocked: true
      });
      alert("Profile saved and permanently locked!");
    } catch (err) { alert(err.message); }
    setSaving(false);
  };

  const handleLogoutClick = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      if (onLogout) onLogout();
      else signOut(getAuth());
    }
  };
  const cleanInput = { ...s.input, background: "#fff", color: "#0f172a" };
  const waitingApprovals = [
    ...pendingUtrs.map((p) => ({ id: p.id, email: p.email, ownerName: p.loftName, lastUtr: p.utr || p.id, isPreSignup: true })),
    ...allUsers.filter((u) => u.paymentStatus === "pending" || (u.paymentStatus === "unpaid" && u.lastUtr))
  ];

  return (
    <div>
      {isAdmin && (
        <section style={{ ...s.card, marginBottom: 14, borderLeft: freeTrialEnabled ? "4px solid #059669" : "4px solid #dc2626", background: freeTrialEnabled ? "#ecfdf5" : "#fef2f2" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <strong style={{ fontSize: 14, color: freeTrialEnabled ? "#064e3b" : "#991b1b" }}>
                {freeTrialEnabled ? "🎁 5-Day Free Trial is ACTIVE" : "🔒 5-Day Free Trial is OFF (Paid Only)"}
              </strong>
              <div style={{ fontSize: 11.5, color: "#475569", marginTop: 2 }}>
                {freeTrialEnabled ? "New users get 5 days free to explore the app." : "New users must pay ₹45 immediately upon signup."}
              </div>
            </div>
            <button
              type="button"
              disabled={togglingTrial}
              onClick={handleToggleFreeTrial}
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                border: "none",
                fontWeight: 800,
                fontSize: 12,
                cursor: "pointer",
                background: freeTrialEnabled ? "#dc2626" : "#059669",
                color: "#fff"
              }}
            >
              {togglingTrial ? "Updating..." : freeTrialEnabled ? "Cancel Free Trial" : "Enable 5-Day Trial"}
            </button>
          </div>
        </section>
      )}

      {isAdmin && (
        <section style={{ ...s.card, marginBottom: 14, borderLeft: "4px solid #f59e0b", background: "#fffbeb" }}>
          <h3 style={{ margin: "0 0 8px", fontSize: 15, color: "#92400e" }}>
            💳 Pending ₹45 Membership Approvals ({waitingApprovals.length})
          </h3>
          {waitingApprovals.length === 0 ? (
            <div style={{ fontSize: 12, color: "#78350f" }}>No pending ₹45 payment requests right now.</div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {waitingApprovals.map((u) => {
                const dupMatches = allUsers.filter((other) => other.id !== u.id && other.lastUtr && other.lastUtr === u.lastUtr);
                return (
                  <div key={u.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, padding: 10, background: "#fff", borderRadius: 8, border: dupMatches.length ? "2px solid #dc2626" : "1px solid #fcd34d" }}>
                    <div>
                      <strong style={{ fontSize: 13, color: "#0f172a" }}>{u.ownerName || u.email}</strong>
                      <div style={{ fontSize: 11, color: "#475569" }}>{u.email}</div>
                      <div style={{ fontSize: 12, color: "#064e3b", marginTop: 2 }}>
                        UTR: <strong style={{ userSelect: "all" }}>{u.lastUtr}</strong>
                      </div>
                      {dupMatches.length > 0 && (
                        <div style={{ fontSize: 11, fontWeight: 800, color: "#dc2626", marginTop: 2 }}>
                          ⚠️ DUPLICATE UTR! Used by: {dupMatches.map((m) => m.email).join(", ")}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" onClick={() => handleApprove180Days(u)} style={{ ...s.greenBtn, padding: "7px 12px", fontSize: 12 }}>
                        ✅ 1-Tap Approve (180d)
                      </button>
                      <button type="button" onClick={() => handleRejectFakeUtr(u)} style={{ padding: "7px 10px", fontSize: 12, fontWeight: 700, borderRadius: 8, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", cursor: "pointer" }}>
                        ❌ Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {isAdmin && <AdminOrganiserBox />}
      {isAdmin && <AdminVipBox />}

      {isAdmin && (
        <section style={{ ...s.card, marginBottom: 14, borderColor: "#059669", background: "#ecfdf5" }}>
          <h3 style={{ margin: "0 0 8px", fontSize: 15, color: "#064e3b" }}>Give Free 6 Months (Existing Users)</h3>
          <form onSubmit={handleGrantFreeAccess} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input type="email" placeholder="Type user's Gmail address" value={freeEmail} onChange={(e) => setFreeEmail(e.target.value)} required style={{ ...cleanInput, flex: 2 }} />
            <button type="submit" disabled={granting} style={{ ...s.greenBtn, padding: "8px 14px", fontSize: 12 }}>{granting ? "Activating..." : "Give Free 6 Months (180d)"}</button>
          </form>
        </section>
      )}

      <section style={{ ...s.card, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <div>
            <h3 style={{ margin: 0, color: "#064e3b", fontSize: 16 }}>
              {loftName || ownerName || "My Loft Profile"} {isProfileLocked && <span style={{ fontSize: 12 }}>🔒</span>}
            </h3>
            {isProfileLocked && (
              <div style={{ fontSize: 12, color: "#1e293b", marginTop: 2, fontWeight: 600 }}>
                👤 {ownerName} • 📍 {clubCity}
              </div>
            )}
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{user?.email || user?.phoneNumber}</div>
            <div style={{ fontSize: 11, color: "#059669", fontWeight: 700, marginTop: 2 }}>
              {isAdmin ? "Admin Lifetime Access" : `Active Plan: ${daysRemaining} days left`}
            </div>
          </div>
          <span style={{ ...s.badge, background: "#059669", color: "#fff" }}>v{appVersion}</span>
        </div>

        {!isProfileLocked && (
          <form onSubmit={handleSaveProfile} style={{ ...s.col, marginTop: 12, paddingTop: 10, borderTop: "1px solid #e2e8f0" }}>
            <div><label style={s.label}>Loft Owner Name</label><input type="text" placeholder="Enter your full name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} style={cleanInput} required /></div>
            <div><label style={s.label}>Loft Name</label><input type="text" placeholder="e.g., Royal High-Flyer Loft" value={loftName} onChange={(e) => setLoftName(e.target.value)} style={cleanInput} required /></div>
            <div><label style={s.label}>Club / City</label><input type="text" placeholder="Enter your city or club name" value={clubCity} onChange={(e) => setClubCity(e.target.value)} style={cleanInput} required /></div>
            <button type="submit" disabled={saving} style={s.greenBtn}>{saving ? "Saving..." : "Save & Lock Profile"}</button>
          </form>
        )}
      </section>

      <section style={s.card}>
        <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>App & Account</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {onCheckUpdate && <button type="button" onClick={onCheckUpdate} style={s.darkBtn}>Check for App Update</button>}
          <button type="button" onClick={handleLogoutClick} style={s.logoutBtn}>Logout Account</button>
        </div>
      </section>
    </div>
  );
}
