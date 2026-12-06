import React, { useState } from "react";
import { collection, addDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { getFirestore } from "firebase/firestore";
import { s } from "./styles.js";

export default function BirdsRoster({ userId, loftBirds, savedPairs }) {
  const db = getFirestore();
  const [name, setName] = useState("");
  const [gender, setGender] = useState("Male");
  const [addedDate, setAddedDate] = useState("");
  const [rosterFilter, setRosterFilter] = useState("all"); // "all", "Male", "Female"

  const handleAddBird = async (e) => {
    e.preventDefault();
    if (!name.trim()) return alert("Enter pigeon name or ring no.");
    await addDoc(collection(db, "loft_birds"), {
      loftId: userId,
      name: name.trim(),
      gender,
      addedDate: addedDate || new Date().toISOString().slice(0, 10),
      createdAt: serverTimestamp()
    });
    setName("");
    setAddedDate("");
  };

  const handleDeleteBird = async (id) => {
    if (window.confirm("Remove this bird from roster?")) {
      await deleteDoc(doc(db, "loft_birds", id));
    }
  };

  // Combine saved roster birds with any parents from active/past pairs
  const activePairs = savedPairs.filter((p) => !p.archived && !p.endedDate);
  const birdMap = {};

  loftBirds.forEach((b) => {
    birdMap[b.name.toLowerCase()] = { ...b };
  });

  savedPairs.forEach((p) => {
    if (p.maleName && !birdMap[p.maleName.toLowerCase()]) {
      birdMap[p.maleName.toLowerCase()] = { id: null, name: p.maleName, gender: "Male", addedDate: p.pairingDate?.slice(0, 10) || "" };
    }
    if (p.femaleName && !birdMap[p.femaleName.toLowerCase()]) {
      birdMap[p.femaleName.toLowerCase()] = { id: null, name: p.femaleName, gender: "Female", addedDate: p.pairingDate?.slice(0, 10) || "" };
    }
  });

  const allBirds = Object.values(birdMap).map((b) => {
    const bLower = b.name.toLowerCase();
    const activePair = activePairs.find(
      (p) => p.maleName?.toLowerCase() === bLower || p.femaleName?.toLowerCase() === bLower
    );
    return {
      ...b,
      isBreeding: Boolean(activePair),
      partner: activePair ? (activePair.maleName?.toLowerCase() === bLower ? activePair.femaleName : activePair.maleName) : null
    };
  });

  const malesCount = allBirds.filter((b) => b.gender === "Male").length;
  const femalesCount = allBirds.filter((b) => b.gender === "Female").length;
  const filteredBirds = allBirds.filter((b) => rosterFilter === "all" || b.gender === rosterFilter);

  const slicerBtn = (val) => ({
    padding: "6px 14px",
    borderRadius: 8,
    border: rosterFilter === val ? "2px solid #059669" : "1px solid #cbd5e1",
    background: rosterFilter === val ? "#059669" : "#fff",
    color: rosterFilter === val ? "#fff" : "#0f172a",
    fontWeight: 700,
    fontSize: 13,
    cursor: "pointer"
  });

  return (
    <section style={{ ...s.card, marginTop: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
        <h3 style={{ margin: 0 }}>Males & Females Roster</h3>
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" onClick={() => setRosterFilter("all")} style={slicerBtn("all")}>All ({allBirds.length})</button>
          <button type="button" onClick={() => setRosterFilter("Male")} style={slicerBtn("Male")}>Males ({malesCount})</button>
          <button type="button" onClick={() => setRosterFilter("Female")} style={slicerBtn("Female")}>Females ({femalesCount})</button>
        </div>
      </div>

      <form onSubmit={handleAddBird} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        <input type="text" placeholder="Pigeon Name / Ring No." value={name} onChange={(e) => setName(e.target.value)} style={{ ...s.input, flex: 2 }} />
        <select value={gender} onChange={(e) => setGender(e.target.value)} style={{ ...s.input, flex: 1 }}>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
        </select>
        <input type="date" value={addedDate} onChange={(e) => setAddedDate(e.target.value)} style={{ ...s.input, flex: 1 }} />
        <button type="submit" style={s.greenBtn}>+ Add Bird</button>
      </form>

      {filteredBirds.length === 0 ? (
        <p style={{ color: "#64748b", fontSize: 13 }}>No pigeons found in this filter.</p>
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          {filteredBirds.map((b, idx) => (
            <div key={b.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: 8, border: "1px solid #e2e8f0", background: b.isBreeding ? "#fef2f2" : "#f0fdf4" }}>
              <div>
                <strong style={{ color: "#0f172a" }}>{b.name}</strong>{" "}
                <span style={{ fontSize: 12, fontWeight: 700, color: b.gender === "Male" ? "#0284c7" : "#db2777" }}>({b.gender})</span>
                <div style={{ fontSize: 12, color: b.isBreeding ? "#dc2626" : "#059669", fontWeight: 700, marginTop: 2 }}>
                  {b.isBreeding ? `RED • In Breeding with ${b.partner}` : "GREEN • Free / Available"}
                </div>
              </div>
              {b.id && (
                <button type="button" onClick={() => handleDeleteBird(b.id)} style={{ ...s.logoutBtn, color: "#dc2626", borderColor: "#fecaca", padding: "4px 10px" }}>
                  Delete
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
