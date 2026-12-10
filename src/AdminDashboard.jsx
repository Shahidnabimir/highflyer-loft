import React, { useState, useEffect } from "react";
import { getFirestore, doc, updateDoc, collection, onSnapshot, query, where, getDocs } from "firebase/firestore";
import { getAuth, signOut } from "firebase/auth";
import { s } from "./styles.js";
import AdminVipBox from "./AdminVipBox.jsx";
import AdminOrganiserBox from "./AdminOrganiserBox.jsx";

export default function AdminDashboard({ user, userProfile, onLogout, appVersion = "2.0", onCheckUpdate, stats = {}, daysRemaining = 0 }) {
  const db = getFirestore();
  const [ownerName, setOwnerName] = useState("");
  const [loftName, setLoftName] = useState("");
  const [clubCity, setClubCity] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [freeEmail, setFreeEmail] = useState("");
  const [granting, setGranting] = useState(false);

  const isAdmin = userProfile?.role === "admin" || (user?.email || "").toLowerCase() === "zoho5780@gmail.com";

  useEffect(() => {
    if (userProfile) {
      setOwnerName(userProfile.ownerName || "");
      setLoftName(userProfile.loftName || "");
      setClubCity(userProfile.clubCity || "");
    }
  }, [userProfile]);

  useEffect(() => {
    if (!isAdmin) return;
    return onSnapshot(collection(db, "users"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((u) => u.paymentStatus === "pending");
      setPendingUsers(list);
    });
  }, [db, isAdmin]);

  const restoreOldData = async () => {
    const oldId = userProfile?.legacyUid || window.prompt("Paste your old loftId from Firestore:");
    if (!oldId || !user?.uid) return;
    try {
      const cols = ["breeding_pairs", "loft_birds", "flying_pigeons", "flight_logs"];
      let count = 0;
      for (const colName of cols) {
        const snap = await getDocs(query(collection(db, colName), where("loftId", "==", oldId.trim())));
        const batch = writeBatch(db);
        snap.docs.forEach((d) => { batch.update(d.ref, { loftId: user.uid }); count++; });
        if (!snap.empty) await batch.commit();
      }
      const tSnap = await getDocs(query(collection(db, "tournaments"), where("organizerUid", "==", oldId.trim())));
      const tBatch = writeBatch(db);
      tSnap.docs.forEach((d) => { tBatch.update(d.ref, { organizerUid: user.uid }); count++; });
      if (!tSnap.empty) await tBatch.commit();
      alert(`Success! Restored ${count} records to your Admin account.`);
    } catch (err) { alert("Restore error: " + err.message); }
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

  const handleApprove180Days = async (targetUser) => {
    const expiryMs = Date.now() + 180 * 24 * 60 * 60 * 1000;
    await updateDoc(doc(db, "users", targetUser.id), { paymentStatus: "paid", subscriptionExpiry: new Date(expiryMs).toISOString(), subscriptionExpiryMs: expiryMs });
    alert(`Activated 6-Month (180 days) plan for ${targetUser.email}!`);
  };


  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user?.uid) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), { ownerName: ownerName.trim(), loftName: loftName.trim(), clubCity: clubCity.trim() });
      alert("Profile saved!");
    } catch (err) { alert(err.message); }
    setSaving(false);
  };

  const handleLogoutClick = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      if (onLogout) onLogout();
      else signOut(getAuth());
    }
  };

  return (
    <div>
      {isAdmin && (
        <button type="button" onClick={restoreOldData} style={{ ...s.darkBtn, width: "100%", marginBottom: 14, padding: 12 }}>
          🔄 Restore All My Previous Loft & Tournament Data
        </button>
      )}

      {isAdmin && <AdminVipBox />}

      {isAdmin && (
        <section style={{ ...s.card, marginBottom: 16, borderColor: "#059669", background: "#ecfdf5" }}>
          <h3 style={{ margin: "0 0 8px", fontSize: 15, color: "#064e3b" }}>Give Free 6 Months (Existing Users)</h3>
          <form onSubmit={handleGrantFreeAccess} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input type="email" placeholder="Type user's Gmail address" value={freeEmail} onChange={(e) => setFreeEmail(e.target.value)} required style={{ ...s.input, flex: 2 }} />
            <button type="submit" disabled={granting} style={{ ...s.greenBtn, padding: "8px 14px", fontSize: 12 }}>{granting ? "Activating..." : "Give Free 6 Months (180d)"}</button>
          </form>
        </section>
      )}

      {isAdmin && pendingUsers.length > 0 && (
        <section style={{ ...s.card, marginBottom: 16, borderColor: "#f59e0b", background: "#fffbeb" }}>
          <h3 style={{ margin: "0 0 10px", fontSize: 15, color: "#b45309" }}>Pending ₹45 Approvals — 6 Months ({pendingUsers.length})</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {pendingUsers.map((u) => (
              <div key={u.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, padding: 10, background: "#fff", borderRadius: 8, border: "1px solid #fde68a" }}>
                <div><strong style={{ fontSize: 13 }}>{u.email}</strong><div style={{ fontSize: 12, color: "#64748b" }}>UTR: <strong>{u.lastUtr}</strong></div></div>
                <button type="button" onClick={() => handleApprove180Days(u)} style={{ ...s.greenBtn, padding: "6px 12px", fontSize: 12 }}>Approve 6 Months (180d)</button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section style={{ ...s.card, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, color: "#064e3b" }}>{ownerName || loftName || "My Loft Profile"}</h3>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{user?.email || user?.phoneNumber}</div>
            <div style={{ fontSize: 12, color: "#059669", fontWeight: 700, marginTop: 2 }}>{isAdmin ? "Admin Lifetime Access" : `Active Plan: ${daysRemaining} days left`}</div>
          </div>
          <span style={{ ...s.badge, background: "#059669", color: "#fff" }}>v{appVersion}</span>
        </div>

        <form onSubmit={handleSaveProfile} style={s.col}>
          <div><label style={s.label}>Loft Owner Name</label><input type="text" placeholder="Enter your full name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} style={s.input} /></div>
          <div><label style={s.label}>Loft Name</label><input type="text" placeholder="e.g., Royal High-Flyer Loft" value={loftName} onChange={(e) => setLoftName(e.target.value)} style={s.input} /></div>
          <div><label style={s.label}>Club / City</label><input type="text" placeholder="Enter your city or club name" value={clubCity} onChange={(e) => setClubCity(e.target.value)} style={s.input} /></div>
          <button type="submit" disabled={saving} style={s.greenBtn}>{saving ? "Saving..." : "Save Profile"}</button>
        </form>
      </section>

      <section style={{ ...s.card, marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>My Loft Summary</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>Roster Birds: <strong>{stats.rosterCount ?? 0}</strong></div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>Active Pairs: <strong>{stats.pairsCount ?? 0}</strong></div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>Baby Pigeons: <strong>{stats.babiesCount ?? 0}</strong></div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>Adult Pigeons: <strong>{stats.adultsCount ?? 0}</strong></div>
        </div>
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
