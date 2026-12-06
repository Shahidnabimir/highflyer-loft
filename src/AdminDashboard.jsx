import React, { useState, useEffect } from "react";
import { getFirestore, doc, updateDoc } from "firebase/firestore";
import { getAuth, signOut } from "firebase/auth";
import { s } from "./styles.js";

export default function AdminDashboard({ user, userProfile, onLogout, appVersion = "1.5", onCheckUpdate, stats = {} }) {
  const db = getFirestore();
  const [ownerName, setOwnerName] = useState("");
  const [loftName, setLoftName] = useState("");
  const [clubCity, setClubCity] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setOwnerName(userProfile.ownerName || "");
      setLoftName(userProfile.loftName || "");
      setClubCity(userProfile.clubCity || "");
    }
  }, [userProfile]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user?.uid) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        ownerName: ownerName.trim(),
        loftName: loftName.trim(),
        clubCity: clubCity.trim()
      });
      alert("Profile saved!");
    } catch (err) {
      alert(err.message);
    }
    setSaving(false);
  };

  const handleLogoutClick = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      if (onLogout) {
        onLogout();
      } else {
        signOut(getAuth());
      }
    }
  };

  return (
    <div>
      <section style={{ ...s.card, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, color: "#064e3b" }}>
              {ownerName || loftName || "My Loft Profile"}
            </h3>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
              {user?.email || user?.phoneNumber}
            </div>
          </div>
          <span style={{ ...s.badge, background: "#059669", color: "#fff" }}>v{appVersion}</span>
        </div>

        <form onSubmit={handleSaveProfile} style={s.col}>
          <div>
            <label style={s.label}>Loft Owner Name</label>
            <input
              type="text"
              placeholder="Enter your full name"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              style={s.input}
            />
          </div>

          <div>
            <label style={s.label}>Loft Name</label>
            <input
              type="text"
              placeholder="e.g., Royal High-Flyer Loft"
              value={loftName}
              onChange={(e) => setLoftName(e.target.value)}
              style={s.input}
            />
          </div>

          <div>
            <label style={s.label}>Club / City</label>
            <input
              type="text"
              placeholder="Enter your city or club name"
              value={clubCity}
              onChange={(e) => setClubCity(e.target.value)}
              style={s.input}
            />
          </div>

          <button type="submit" disabled={saving} style={s.greenBtn}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </section>

      <section style={{ ...s.card, marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>My Loft Summary</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            Roster Birds: <strong>{stats.rosterCount ?? 0}</strong>
          </div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            Active Pairs: <strong>{stats.pairsCount ?? 0}</strong>
          </div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            Baby Pigeons: <strong>{stats.babiesCount ?? 0}</strong>
          </div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            Adult Pigeons: <strong>{stats.adultsCount ?? 0}</strong>
          </div>
        </div>
      </section>

      <section style={s.card}>
        <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>App & Account</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {onCheckUpdate && (
            <button
              type="button"
              onClick={onCheckUpdate}
              style={{ ...s.darkBtn, width: "100%", padding: 10 }}
            >
              Refresh / Check for App Updates
            </button>
          )}
          <button
            type="button"
            onClick={handleLogoutClick}
            style={{ width: "100%", padding: 10, borderRadius: 8, border: "none", background: "#dc2626", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" }}
          >
            Logout
          </button>
        </div>
      </section>
    </div>
  );
}
