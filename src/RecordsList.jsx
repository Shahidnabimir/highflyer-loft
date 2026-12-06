import React, { useState } from "react";
import { doc, updateDoc, getFirestore } from "firebase/firestore";
import { s } from "./styles.js";
import { getBabies } from "./pedigree.js";

export default function RecordsList({ viewMode, savedPairs, moultingBabies, adultPigeons, onDelete, onSaveAdult }) {
  const db = getFirestore();
  const [editingId, setEditingId] = useState(null);
  const [newBabyName, setNewBabyName] = useState("");
  const [newBabyDate, setNewBabyDate] = useState("");
  const [adultFilter, setAdultFilter] = useState("all");
  const [editingAdultKey, setEditingAdultKey] = useState(null);
  const [editGender, setEditGender] = useState("Male");
  const [makeBreederChecked, setMakeBreederChecked] = useState(false);

  const handleAddConsecutiveBaby = async (pair) => {
    if (!newBabyName.trim()) return alert("Enter baby name or ring no.");
    const currentBabies = getBabies(pair);
    const updated = [...currentBabies, { name: newBabyName.trim(), comeDate: newBabyDate || new Date().toISOString().slice(0, 10) }];
    await updateDoc(doc(db, "breeding_pairs", pair.id), { babyNames: updated });
    setNewBabyName("");
    setNewBabyDate("");
  };

  const handleEndBreeding = async (pair) => {
    if (window.confirm("End breeding for this pair? Both birds will turn Green (Free) in your roster, and all babies stay saved.")) {
      await updateDoc(doc(db, "breeding_pairs", pair.id), { endedDate: new Date().toISOString().slice(0, 10) });
    }
  };

  const slicerBtn = (val) => ({
    padding: "6px 12px",
    borderRadius: 8,
    border: adultFilter === val ? "2px solid #059669" : "1px solid #cbd5e1",
    background: adultFilter === val ? "#059669" : "#fff",
    color: adultFilter === val ? "#fff" : "#0f172a",
    fontWeight: 700,
    fontSize: 12,
    cursor: "pointer"
  });

  if (viewMode === "babies") {
    return (
      <section style={{ ...s.card, marginTop: 18 }}>
        <h3 style={{ margin: "0 0 12px" }}>Baby Pigeons (0–104 Days) ({moultingBabies.length})</h3>
        {moultingBabies.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13 }}>No baby pigeons recorded yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {moultingBabies.map((b, i) => (
              <div key={i} style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #bae6fd", background: "#f0f9ff" }}>
                <strong style={{ color: "#0369a1" }}>{b.name}</strong> —{" "}
                <span style={{ fontSize: 12, fontWeight: 700 }}>{b.ageDays !== null ? `${b.ageDays} days old` : "Date not set"}</span>
                <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
                  Parents: <strong>{b.father}</strong> × <strong>{b.mother}</strong> | Hatch/Come Date: {b.comeDate || "N/A"}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }


  if (viewMode === "adults") {
    const malesCount = adultPigeons.filter((b) => b.gender === "Male").length;
    const femalesCount = adultPigeons.filter((b) => b.gender === "Female").length;
    const unassignedCount = adultPigeons.filter((b) => !b.gender).length;

    const filteredAdults = adultPigeons.filter((b) => {
      if (adultFilter === "all") return true;
      if (adultFilter === "Unassigned") return !b.gender;
      return b.gender === adultFilter;
    });

    return (
      <section style={{ ...s.card, marginTop: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Adult Pigeons (&gt;104 Days) ({adultPigeons.length})</h3>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" onClick={() => setAdultFilter("all")} style={slicerBtn("all")}>All ({adultPigeons.length})</button>
            <button type="button" onClick={() => setAdultFilter("Male")} style={slicerBtn("Male")}>Males ({malesCount})</button>
            <button type="button" onClick={() => setAdultFilter("Female")} style={slicerBtn("Female")}>Females ({femalesCount})</button>
            <button type="button" onClick={() => setAdultFilter("Unassigned")} style={slicerBtn("Unassigned")}>Not Set ({unassignedCount})</button>
          </div>
        </div>

        {filteredAdults.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13 }}>No adult pigeons in this filter.</p>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {filteredAdults.map((b, i) => {
              const rowKey = `${b.pairId}_${b.babyIndex}`;
              const isEditing = editingAdultKey === rowKey;
              return (
                <div key={rowKey || i} style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #bbf7d0", background: "#f0fdf4" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div style={{ color: "#0f172a", fontSize: 14 }}>
                      <strong style={{ color: "#065f46" }}>{b.name}</strong>{" "}
                      <span style={{ fontWeight: 700, fontSize: 12, color: b.gender === "Male" ? "#0284c7" : b.gender === "Female" ? "#db2777" : "#b45309" }}>
                        ({b.gender || "Not Set"})
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setEditingAdultKey(null);
                        } else {
                          setEditingAdultKey(rowKey);
                          setEditGender(b.gender || "Male");
                          setMakeBreederChecked(false);
                        }
                      }}
                      style={{ padding: "3px 10px", borderRadius: 6, border: "1px solid #059669", background: "#fff", color: "#065f46", fontWeight: 700, fontSize: 11, cursor: "pointer" }}
                    >
                      {isEditing ? "Close" : "Edit"}
                    </button>
                  </div>

                  {isEditing && (
                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid #bbf7d0", display: "grid", gap: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>Gender:</label>
                        <select value={editGender} onChange={(e) => setEditGender(e.target.value)} style={{ ...s.input, padding: "6px 8px", fontSize: 13 }}>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                        </select>
                      </div>

                      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, color: "#0369a1", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={makeBreederChecked}
                          onChange={(e) => setMakeBreederChecked(e.target.checked)}
                        />
                        Make this pigeon as a breeder ({editGender})
                      </label>

                      <button
                        type="button"
                        onClick={async () => {
                          await onSaveAdult(b, editGender, makeBreederChecked);
                          setEditingAdultKey(null);
                          setMakeBreederChecked(false);
                        }}
                        style={{ ...s.greenBtn, padding: "7px 14px", fontSize: 13 }}
                      >
                        Save
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  return (
    <section style={{ ...s.card, marginTop: 18 }}>
      <h3 style={{ margin: "0 0 12px" }}>Active Breeding Pairs ({savedPairs.length})</h3>
      {savedPairs.length === 0 ? (
        <p style={{ color: "#64748b", fontSize: 13 }}>No active pairs right now.</p>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {savedPairs.map((p) => {
            const babies = getBabies(p);
            return (
              <div key={p.id} style={{ padding: 12, borderRadius: 8, border: "1px solid #cbd5e1", background: p.endedDate ? "#f8fafc" : "#fff" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div>
                    <strong style={{ fontSize: 15, color: "#064e3b" }}>{p.maleName} × {p.femaleName}</strong>
                    <div style={{ fontSize: 12, color: "#64748b" }}>Paired: {p.pairingDate?.slice(0, 10)} {p.endedDate && `• Ended: ${p.endedDate}`}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button type="button" onClick={() => setEditingId(editingId === p.id ? null : p.id)} style={{ ...s.darkBtn, padding: "5px 10px", fontSize: 12 }}>
                      {editingId === p.id ? "Close" : "+ Add Baby"}
                    </button>
                    {!p.endedDate && (
                      <button type="button" onClick={() => handleEndBreeding(p)} style={{ ...s.logoutBtn, color: "#b45309", borderColor: "#fde68a", padding: "5px 10px", fontSize: 12 }}>
                        End Pair
                      </button>
                    )}
                    <button type="button" onClick={() => onDelete(p.id)} style={{ ...s.logoutBtn, color: "#dc2626", borderColor: "#fecaca", padding: "5px 10px", fontSize: 12 }}>
                      Remove Pair
                    </button>
                  </div>
                </div>

                {babies.length > 0 && (
                  <div style={{ marginTop: 8, fontSize: 13, color: "#0f172a" }}>
                    <strong>Babies:</strong> {babies.map((b) => `${b.name}${b.gender ? ` (${b.gender})` : ""}`).join(", ")}
                  </div>
                )}

                {editingId === p.id && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10, paddingTop: 10, borderTop: "1px solid #e2e8f0" }}>
                    <input type="text" placeholder="New Baby Name / Ring" value={newBabyName} onChange={(e) => setNewBabyName(e.target.value)} style={{ ...s.input, flex: 2 }} />
                    <input type="date" value={newBabyDate} onChange={(e) => setNewBabyDate(e.target.value)} style={{ ...s.input, flex: 1 }} />
                    <button type="button" onClick={() => handleAddConsecutiveBaby(p)} style={{ ...s.greenBtn, padding: "8px 14px" }}>Save Baby</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
