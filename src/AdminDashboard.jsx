import React, { useState, useEffect } from "react";
import { getFirestore, collection, onSnapshot, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { getAuth, signOut } from "firebase/auth";
import { s } from "./styles.js";

export default function AdminDashboard({ onLogout }) {
  const db = getFirestore();
  const [usersList, setUsersList] = useState([]);
  const [tournaments, setTournaments] = useState([]);

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "users"), (snap) => {
      setUsersList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const u2 = onSnapshot(collection(db, "tournaments"), (snap) => {
      setTournaments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => { u1(); u2(); };
  }, [db]);

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      signOut(getAuth());
    }
  };

  const toggleRole = async (u) => {
    const nextRole = u.role === "admin" ? "user" : "admin";
    if (window.confirm(`Change ${u.email || u.phone} role to ${nextRole.toUpperCase()}?`)) {
      await updateDoc(doc(db, "users", u.id), { role: nextRole });
    }
  };

  const toggleBan = async (u) => {
    const nextStatus = u.status === "banned" ? "active" : "banned";
    if (window.confirm(`Set ${u.email || u.phone} status to ${nextStatus.toUpperCase()}?`)) {
      await updateDoc(doc(db, "users", u.id), { status: nextStatus });
    }
  };

  const handleDeleteTourney = async (id) => {
    if (window.confirm("Delete this tournament permanently?")) {
      await deleteDoc(doc(db, "tournaments", id));
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#064e3b", color: "#fff", padding: "14px 16px", borderRadius: 10, marginBottom: 18 }}>
        <div>
          <strong style={{ fontSize: 16, display: "block" }}>Admin Control Panel</strong>
          <span style={{ fontSize: 12, color: "#a7f3d0" }}>Manage Loft Owners & Tournaments</span>
        </div>
        <button type="button" onClick={handleLogout} style={{ background: "#dc2626", color: "#fff", border: "none", padding: "8px 16px", borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
          Logout
        </button>
      </div>

      <section style={{ ...s.card, marginBottom: 18 }}>
        <h3 style={{ margin: "0 0 12px" }}>Registered Loft Owners ({usersList.length})</h3>
        <div style={{ display: "grid", gap: 8 }}>
          {usersList.map((u) => (
            <div key={u.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, padding: "10px 12px", borderRadius: 8, border: "1px solid #e2e8f0", background: u.status === "banned" ? "#fef2f2" : "#f8fafc" }}>
              <div>
                <strong style={{ fontSize: 14 }}>{u.email || u.phone || u.id}</strong>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  Role: <strong>{(u.role || "user").toUpperCase()}</strong> • Status: <strong style={{ color: u.status === "banned" ? "#dc2626" : "#059669" }}>{(u.status || "active").toUpperCase()}</strong>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" onClick={() => toggleRole(u)} style={{ ...s.darkBtn, padding: "5px 10px", fontSize: 12 }}>
                  {u.role === "admin" ? "Remove Admin" : "Make Admin"}
                </button>
                <button type="button" onClick={() => toggleBan(u)} style={{ ...s.logoutBtn, color: u.status === "banned" ? "#059669" : "#dc2626", borderColor: "#cbd5e1", padding: "5px 10px", fontSize: 12 }}>
                  {u.status === "banned" ? "Unban" : "Ban User"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={s.card}>
        <h3 style={{ margin: "0 0 12px" }}>Moderate Tournaments ({tournaments.length})</h3>
        {tournaments.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13 }}>No tournaments created yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {tournaments.map((t) => (
              <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div>
                  <strong>{t.name || "Tournament"}</strong>
                  <div style={{ fontSize: 12, color: "#64748b" }}>Date: {t.date || "N/A"}</div>
                </div>
                <button type="button" onClick={() => handleDeleteTourney(t.id)} style={{ ...s.logoutBtn, color: "#dc2626", borderColor: "#fecaca", padding: "5px 10px", fontSize: 12 }}>
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
