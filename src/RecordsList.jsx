import React, { useState } from "react";
import { collection, addDoc, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase.js";
import { s } from "./styles.js";
import { getBabies } from "./pedigree.js";

export default function RecordsList({ userId, viewMode, savedPairs, allPairs, moultingBabies, adultPigeons, onDelete, onSaveAdult, onRenamePigeon, onDeletePigeon }) {
  const [addBabyId, setAddBabyId] = useState(null);
  const [babyName, setBabyName] = useState("");
  const [babyDate, setBabyDate] = useState("");
  const [pairId, setPairId] = useState("");
  const [editKey, setEditKey] = useState(null);
  const [editVal, setEditVal] = useState("");
  const [editVal2, setEditVal2] = useState("");
  const [gender, setGender] = useState("Male");
  const [breeder, setBreeder] = useState(false);

  const pairOptions = allPairs || savedPairs;

  const addDirectOffspring = async (e, isAdult) => {
    e.preventDefault();
    if (!babyName.trim()) return alert("Enter pigeon name or ring no.");
    const defaultDate = isAdult ? new Date(Date.now() - 120 * 86400000).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
    const entry = { name: babyName.trim(), comeDate: babyDate || defaultDate, ...(isAdult ? { gender } : {}) };
    const target = pairOptions.find((p) => p.id === pairId);
    if (target) {
      await updateDoc(doc(db, "breeding_pairs", target.id), { babyNames: [...getBabies(target), entry] });
    } else {
      await addDoc(collection(db, "breeding_pairs"), { loftId: userId, maleName: "Unknown", femaleName: "Unknown", archived: true, babyNames: [entry], createdAt: serverTimestamp() });
    }
    setBabyName(""); setBabyDate(""); setPairId("");
  };

  const saveBabyName = async (pId, idx, oldName) => {
    const val = editVal.trim();
    const pair = pairOptions.find((p) => p.id === pId);
    if (!val || !pair) return;
    await updateDoc(doc(db, "breeding_pairs", pId), { babyNames: getBabies(pair).map((b, i) => (i === idx ? { ...b, name: val } : b)) });
    if (onRenamePigeon) await onRenamePigeon(oldName, val);
    setEditKey(null);
  };

  if (viewMode === "babies") {
    return (
      <section style={{ ...s.card, marginTop: 18 }}>
        <h3 style={{ margin: "0 0 12px" }}>Baby Pigeons (0–104d) ({moultingBabies.length})</h3>
        <form onSubmit={(e) => addDirectOffspring(e, false)} style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          <input placeholder="Baby Name / Ring" value={babyName} onChange={(e) => setBabyName(e.target.value)} style={{ ...s.input, flex: 2 }} />
          <select value={pairId} onChange={(e) => setPairId(e.target.value)} style={{ ...s.input, flex: 2 }}>
            <option value="">Select Parents (If Known)</option>
            {pairOptions.filter((p) => p.maleName !== "Unknown").map((p) => <option key={p.id} value={p.id}>{p.maleName} × {p.femaleName}</option>)}
          </select>
          <input type="date" value={babyDate} onChange={(e) => setBabyDate(e.target.value)} style={{ ...s.input, flex: 1 }} />
          <button type="submit" style={s.greenBtn}>+ Add Baby</button>
        </form>
        {moultingBabies.map((b) => {
          const k = `b_${b.pairId}_${b.babyIndex}`;
          return (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 10, marginBottom: 8, borderRadius: 8, border: "1px solid #bae6fd", background: "#f0f9ff" }}>
              <div>
                {editKey === k ? <span style={{ display: "flex", gap: 6 }}><input value={editVal} onChange={(e) => setEditVal(e.target.value)} style={s.input} /><button type="button" onClick={() => saveBabyName(b.pairId, b.babyIndex, b.name)} style={s.greenBtn}>Save</button></span> : <strong style={{ color: "#0369a1" }}>{b.name} ({b.ageDays ?? "?"}d)</strong>}
                <div style={{ fontSize: 12, color: "#475569" }}>Parents: {b.father} × {b.mother}</div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" onClick={() => { setEditKey(editKey === k ? null : k); setEditVal(b.name); }} style={{ ...s.logoutBtn, color: "#0369a1", padding: "4px 8px" }}>Edit</button>
                <button type="button" onClick={() => onDeletePigeon?.(b.name, b.pairId, b.babyIndex, "baby")} style={{ ...s.logoutBtn, color: "#dc2626", padding: "4px 8px" }}>Delete</button>
              </div>
            </div>
          );
        })}
      </section>
    );
  }

  if (viewMode === "adults") {
    return (
      <section style={{ ...s.card, marginTop: 18 }}>
        <h3 style={{ margin: "0 0 12px" }}>Adult Pigeons (&gt;104d) ({adultPigeons.length})</h3>
        <form onSubmit={(e) => addDirectOffspring(e, true)} style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          <input placeholder="Adult Name / Ring" value={babyName} onChange={(e) => setBabyName(e.target.value)} style={{ ...s.input, flex: 2 }} />
          <select value={gender} onChange={(e) => setGender(e.target.value)} style={{ ...s.input, flex: 1 }}><option value="Male">Male</option><option value="Female">Female</option></select>
          <select value={pairId} onChange={(e) => setPairId(e.target.value)} style={{ ...s.input, flex: 2 }}>
            <option value="">Select Parents (If Known)</option>
            {pairOptions.filter((p) => p.maleName !== "Unknown").map((p) => <option key={p.id} value={p.id}>{p.maleName} × {p.femaleName}</option>)}
          </select>
          <button type="submit" style={s.greenBtn}>+ Add Adult</button>
        </form>
        {adultPigeons.map((b) => {
          const k = `a_${b.pairId}_${b.babyIndex}`;
          return (
            <div key={k} style={{ padding: 10, marginBottom: 8, borderRadius: 8, border: "1px solid #bbf7d0", background: "#f0fdf4" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div><strong>{b.name} ({b.gender || "Not Set"})</strong><div style={{ fontSize: 12, color: "#475569" }}>Parents: {b.father} × {b.mother}</div></div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" onClick={() => { setEditKey(editKey === k ? null : k); setEditVal(b.name); setGender(b.gender || "Male"); setBreeder(false); }} style={{ ...s.logoutBtn, color: "#065f46", padding: "4px 8px" }}>Edit</button>
                  <button type="button" onClick={() => onDeletePigeon?.(b.name, b.pairId, b.babyIndex, "adult")} style={{ ...s.logoutBtn, color: "#dc2626", padding: "4px 8px" }}>Delete</button>
                </div>
              </div>
              {editKey === k && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  <input value={editVal} onChange={(e) => setEditVal(e.target.value)} style={s.input} />
                  <select value={gender} onChange={(e) => setGender(e.target.value)} style={s.input}><option value="Male">Male</option><option value="Female">Female</option></select>
                  <label style={{ fontSize: 12 }}><input type="checkbox" checked={breeder} onChange={(e) => setBreeder(e.target.checked)} /> Breeder</label>
                  <button type="button" onClick={async () => { await onSaveAdult(b, gender, breeder, editVal); setEditKey(null); }} style={s.greenBtn}>Save</button>
                </div>
              )}
            </div>
          );
        })}
      </section>
    );
  }

  return (
    <section style={{ ...s.card, marginTop: 18 }}>
      <h3 style={{ margin: "0 0 12px" }}>Active Breeding Pairs ({savedPairs.length})</h3>
      {savedPairs.map((p) => (
        <div key={p.id} style={{ padding: 12, marginBottom: 8, borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
            {editKey === p.id ? <span style={{ display: "flex", gap: 6 }}><input value={editVal} onChange={(e) => setEditVal(e.target.value)} style={s.input} /><input value={editVal2} onChange={(e) => setEditVal2(e.target.value)} style={s.input} /><button type="button" onClick={async () => { await updateDoc(doc(db, "breeding_pairs", p.id), { maleName: editVal.trim(), femaleName: editVal2.trim() }); await onRenamePigeon?.(p.maleName, editVal.trim()); await onRenamePigeon?.(p.femaleName, editVal2.trim()); setEditKey(null); }} style={s.greenBtn}>Save</button></span> : <strong style={{ color: "#064e3b" }}>{p.maleName} × {p.femaleName}</strong>}
            <div style={{ display: "flex", gap: 6 }}>
              <button type="button" onClick={() => { setEditKey(editKey === p.id ? null : p.id); setEditVal(p.maleName); setEditVal2(p.femaleName); }} style={{ ...s.logoutBtn, color: "#065f46", padding: "4px 8px" }}>Edit</button>
              <button type="button" onClick={() => setAddBabyId(addBabyId === p.id ? null : p.id)} style={{ ...s.darkBtn, padding: "4px 8px", fontSize: 12 }}>+ Baby</button>
              <button type="button" onClick={() => onDelete(p.id)} style={{ ...s.logoutBtn, color: "#dc2626", padding: "4px 8px" }}>Delete</button>
            </div>
          </div>
          {addBabyId === p.id && <div style={{ display: "flex", gap: 6, marginTop: 8 }}><input placeholder="Baby Name" value={babyName} onChange={(e) => setBabyName(e.target.value)} style={s.input} /><input type="date" value={babyDate} onChange={(e) => setBabyDate(e.target.value)} style={s.input} /><button type="button" onClick={async () => { if (!babyName.trim()) return; await updateDoc(doc(db, "breeding_pairs", p.id), { babyNames: [...getBabies(p), { name: babyName.trim(), comeDate: babyDate || new Date().toISOString().slice(0, 10) }] }); setBabyName(""); setAddBabyId(null); }} style={s.greenBtn}>Save</button></div>}
        </div>
      ))}
    </section>
  );
}
