import React, { useState } from "react";
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase.js";
import { s } from "./styles.js";

export default function BirdsRoster({ userId, loftBirds, savedPairs, onRenameBird, onMoveToTrash }) {
  const [name, setName] = useState("");
  const [gender, setGender] = useState("Male");
  const [addedDate, setAddedDate] = useState("");
  const [filter, setFilter] = useState("all");
  const [editKey, setEditKey] = useState(null);
  const [editVal, setEditVal] = useState("");

  const addBird = async (e) => {
    e.preventDefault();
    if (!name.trim()) return alert("Enter pigeon name or ring no.");
    await addDoc(collection(db, "loft_birds"), { loftId: userId, name: name.trim(), gender, addedDate: addedDate || new Date().toISOString().slice(0, 10), createdAt: serverTimestamp() });
    setName(""); setAddedDate("");
  };

  const saveEdit = async (b) => {
    const val = editVal.trim();
    if (!val) return;
    if (b.id) await updateDoc(doc(db, "loft_birds", b.id), { name: val });
    if (onRenameBird) await onRenameBird(b.name, val);
    setEditKey(null);
  };

  const delBird = async (b) => {
    if (!window.confirm(`Move "${b.name}" to 30-day Deleted Box?`)) return;
    if (b.id) await deleteDoc(doc(db, "loft_birds", b.id));
    else await addDoc(collection(db, "loft_birds"), { loftId: userId, name: b.name, gender: b.gender, hiddenFromRoster: true, createdAt: serverTimestamp() });
    if (onMoveToTrash) await onMoveToTrash({ name: b.name, source: "roster", birdData: { name: b.name, gender: b.gender, addedDate: b.addedDate || "" } });
  };

  const active = savedPairs.filter((p) => !p.archived && !p.endedDate);
  const hidden = new Set(loftBirds.filter((b) => b.hiddenFromRoster).map((b) => b.name.toLowerCase()));
  const map = {};
  loftBirds.filter((b) => !b.hiddenFromRoster && (b.gender === "Male" || b.gender === "Female")).forEach((b) => { map[b.name.toLowerCase()] = { ...b }; });
  savedPairs.forEach((p) => {
    if (p.maleName && !hidden.has(p.maleName.toLowerCase()) && !map[p.maleName.toLowerCase()]) map[p.maleName.toLowerCase()] = { id: null, name: p.maleName, gender: "Male" };
    if (p.femaleName && !hidden.has(p.femaleName.toLowerCase()) && !map[p.femaleName.toLowerCase()]) map[p.femaleName.toLowerCase()] = { id: null, name: p.femaleName, gender: "Female" };
  });

  const birds = Object.values(map).map((b) => {
    const pair = active.find((p) => p.maleName?.toLowerCase() === b.name.toLowerCase() || p.femaleName?.toLowerCase() === b.name.toLowerCase());
    return { ...b, isBreeding: Boolean(pair), partner: pair ? (pair.maleName?.toLowerCase() === b.name.toLowerCase() ? pair.femaleName : pair.maleName) : null };
  });

  const shown = birds.filter((b) => filter === "all" || b.gender === filter);
  const btn = (v) => ({ padding: "6px 12px", borderRadius: 8, border: filter === v ? "2px solid #059669" : "1px solid #cbd5e1", background: filter === v ? "#059669" : "#fff", color: filter === v ? "#fff" : "#0f172a", fontWeight: 700, fontSize: 12, cursor: "pointer" });

  return (
    <section style={{ ...s.card, marginTop: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>Breeding Birds Roster</h3>
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" onClick={() => setFilter("all")} style={btn("all")}>All ({birds.length})</button>
          <button type="button" onClick={() => setFilter("Male")} style={btn("Male")}>Males ({birds.filter((b) => b.gender === "Male").length})</button>
          <button type="button" onClick={() => setFilter("Female")} style={btn("Female")}>Females ({birds.filter((b) => b.gender === "Female").length})</button>
        </div>
      </div>

      <form onSubmit={addBird} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        <input type="text" placeholder="Pigeon Name / Ring No." value={name} onChange={(e) => setName(e.target.value)} style={{ ...s.input, flex: 2 }} />
        <select value={gender} onChange={(e) => setGender(e.target.value)} style={{ ...s.input, flex: 1 }}><option value="Male">Male</option><option value="Female">Female</option></select>
        <input type="date" value={addedDate} onChange={(e) => setAddedDate(e.target.value)} style={{ ...s.input, flex: 1 }} />
        <button type="submit" style={s.greenBtn}>+ Add Bird</button>
      </form>

      <div style={{ display: "grid", gap: 8 }}>
        {shown.map((b, i) => {
          const k = b.id || `${b.name}_${i}`;
          return (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "10px 12px", borderRadius: 8, border: "1px solid #e2e8f0", background: b.isBreeding ? "#fef2f2" : "#f0fdf4" }}>
              <div>
                {editKey === k ? (
                  <span style={{ display: "flex", gap: 6 }}>
                    <input value={editVal} onChange={(e) => setEditVal(e.target.value)} style={{ ...s.input, padding: "4px 8px" }} />
                    <button type="button" onClick={() => saveEdit(b)} style={{ ...s.greenBtn, padding: "4px 10px" }}>Save</button>
                  </span>
                ) : (
                  <><strong style={{ color: "#0f172a" }}>{b.name}</strong> <span style={{ fontSize: 12, fontWeight: 700, color: b.gender === "Male" ? "#0284c7" : "#db2777" }}>({b.gender})</span></>
                )}
                <div style={{ fontSize: 12, fontWeight: 700, color: b.isBreeding ? "#dc2626" : "#059669" }}>{b.isBreeding ? `RED • In Breeding with ${b.partner}` : "GREEN • Free / Available"}</div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" onClick={() => { setEditKey(editKey === k ? null : k); setEditVal(b.name); }} style={{ ...s.logoutBtn, color: "#065f46", borderColor: "#059669", padding: "4px 10px" }}>Edit</button>
                <button type="button" onClick={() => delBird(b)} style={{ ...s.logoutBtn, color: "#dc2626", borderColor: "#fecaca", padding: "4px 10px" }}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
