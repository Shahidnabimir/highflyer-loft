import React, { useState, useEffect } from "react";
import { collection, addDoc, updateDoc, deleteDoc, doc, query, where, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase.js";
import { s } from "./styles.js";
import { getBabies, getAgeDays, findPigeonDetails, checkMatingRelation } from "./pedigree.js";
import RecordsList from "./RecordsList.jsx";
import BirdsRoster from "./BirdsRoster.jsx";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export default function BreedingDashboard({ user, userProfile }) {
  const [maleName, setMaleName] = useState("");
  const [femaleName, setFemaleName] = useState("");
  const [pairingDate, setPairingDate] = useState("");
  const [savedPairs, setSavedPairs] = useState([]);
  const [loftBirds, setLoftBirds] = useState([]);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("roster");

  useEffect(() => {
    const ids = Array.from(new Set([user.uid, userProfile?.legacyUid].filter(Boolean)));
    const u1 = onSnapshot(query(collection(db, "breeding_pairs"), where("loftId", "in", ids)), (snap) => setSavedPairs(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const u2 = onSnapshot(query(collection(db, "loft_birds"), where("loftId", "in", ids)), (snap) => {
      const now = Date.now();
      const all = [];
      snap.docs.forEach((d) => {
        const item = { id: d.id, ...d.data() };
        if (item.inTrash && item.deletedAtMs && now - item.deletedAtMs >= THIRTY_DAYS_MS) {
          deleteDoc(doc(db, "loft_birds", d.id)).catch(() => {});
        } else {
          all.push(item);
        }
      });
      setLoftBirds(all);
    });
    return () => { u1(); u2(); };
  }, [user, userProfile]);

  const handleSavePair = async (e) => {
    e.preventDefault();
    if (!maleName.trim() || !femaleName.trim()) return alert("Enter Male and Female names.");
    await addDoc(collection(db, "breeding_pairs"), { loftId: user.uid, maleName: maleName.trim(), femaleName: femaleName.trim(), pairingDate: pairingDate || new Date().toISOString().slice(0, 10), babyNames: [], createdAt: serverTimestamp() });
    setMaleName(""); setFemaleName(""); setPairingDate(""); setViewMode("all");
  };

  const handleMoveToTrash = async (payload) => {
    await addDoc(collection(db, "loft_birds"), {
      ...payload,
      loftId: user.uid,
      inTrash: true,
      hiddenFromRoster: true,
      deletedAtMs: Date.now(),
      createdAt: serverTimestamp()
    });
  };

  const handleDeletePair = async (id) => {
    const pair = savedPairs.find((p) => p.id === id);
    if (!pair) return;
    if (!window.confirm(`Move pair "${pair.maleName} × ${pair.femaleName}" to 30-day Deleted Box?`)) return;
    await updateDoc(doc(db, "breeding_pairs", id), { archived: true, endedDate: new Date().toISOString().slice(0, 10) });
    await handleMoveToTrash({ name: `${pair.maleName} × ${pair.femaleName}`, source: "pair", pairId: id });
  };

  const handleRenamePigeon = async (oldName, newName) => {
    const t = newName.trim();
    if (!t || !oldName || t === oldName) return;
    const o = oldName.toLowerCase();
    for (const b of loftBirds) if (!b.inTrash && b.name?.toLowerCase() === o) await updateDoc(doc(db, "loft_birds", b.id), { name: t });
    for (const p of savedPairs) {
      const u = {};
      if (p.maleName?.toLowerCase() === o) u.maleName = t;
      if (p.femaleName?.toLowerCase() === o) u.femaleName = t;
      const next = getBabies(p).map((b) => (b.name?.toLowerCase() === o ? { ...b, name: t } : b));
      if (JSON.stringify(next) !== JSON.stringify(getBabies(p))) u.babyNames = next;
      if (Object.keys(u).length) await updateDoc(doc(db, "breeding_pairs", p.id), u);
    }
  };



  const handleDeletePigeon = async (name, pairId = null, idx = null, source = "offspring") => {
    if (!window.confirm(`Move "${name}" to 30-day Deleted Box?`)) return;
    let savedData = { name };
    if (pairId !== null && idx !== null) {
      const p = savedPairs.find((x) => x.id === pairId);
      const targetBaby = p ? getBabies(p)[idx] : null;
      if (targetBaby) savedData = { ...targetBaby };
      if (p) await updateDoc(doc(db, "breeding_pairs", pairId), { babyNames: getBabies(p).filter((_, i) => i !== idx) });
    }
    for (const b of loftBirds) {
      if (!b.inTrash && b.name?.toLowerCase() === name.toLowerCase()) await deleteDoc(doc(db, "loft_birds", b.id));
    }
    await handleMoveToTrash({ name, source, pairId, birdData: savedData });
  };

  const handleRestoreFromTrash = async (item) => {
    if (item.source === "pair" && item.pairId) {
      await updateDoc(doc(db, "breeding_pairs", item.pairId), { archived: false, endedDate: "" });
    } else if (item.source === "roster") {
      const hiddenDoc = loftBirds.find((b) => !b.inTrash && b.hiddenFromRoster && b.name?.toLowerCase() === item.name?.toLowerCase());
      if (hiddenDoc) await deleteDoc(doc(db, "loft_birds", hiddenDoc.id));
      else await addDoc(collection(db, "loft_birds"), { loftId: user.uid, name: item.name, gender: item.birdData?.gender || "Male", addedDate: item.birdData?.addedDate || new Date().toISOString().slice(0, 10), createdAt: serverTimestamp() });
    } else if (item.pairId) {
      const p = savedPairs.find((x) => x.id === item.pairId);
      if (p) await updateDoc(doc(db, "breeding_pairs", p.id), { babyNames: [...getBabies(p), item.birdData || { name: item.name, comeDate: new Date().toISOString().slice(0, 10) }] });
    }
    await deleteDoc(doc(db, "loft_birds", item.id));
  };

  const handleSaveAdult = async (adultBird, selectedGender, makeBreeder, updatedName) => {
    const finalName = (updatedName || adultBird.name).trim();
    const parentPair = savedPairs.find((p) => p.id === adultBird.pairId);
    if (parentPair) {
      const updatedBabies = getBabies(parentPair).map((b, idx) => idx === adultBird.babyIndex ? { ...b, name: finalName, gender: selectedGender, promotedToBreeder: makeBreeder || Boolean(b.promotedToBreeder) } : b);
      await updateDoc(doc(db, "breeding_pairs", parentPair.id), { babyNames: updatedBabies });
    }
    const existing = loftBirds.find((lb) => !lb.inTrash && lb.name.toLowerCase() === adultBird.name.toLowerCase());
    if (existing) await updateDoc(doc(db, "loft_birds", existing.id), { name: finalName, gender: selectedGender });
    else if (makeBreeder) await addDoc(collection(db, "loft_birds"), { loftId: user.uid, name: finalName, gender: selectedGender, addedDate: new Date().toISOString().slice(0, 10), createdAt: serverTimestamp() });
    if (makeBreeder) setViewMode("roster");
  };

  const trashBirds = loftBirds.filter((b) => b.inTrash);
  const activeLoftBirds = loftBirds.filter((b) => !b.inTrash);
  const activePairs = savedPairs.filter((p) => !p.archived);
  const rosterMales = activeLoftBirds.filter((b) => !b.hiddenFromRoster && b.gender === "Male");
  const rosterFemales = activeLoftBirds.filter((b) => !b.hiddenFromRoster && b.gender === "Female");
  const pedigreeMatches = findPigeonDetails(search, savedPairs, activeLoftBirds);
  const relationAlert = checkMatingRelation(maleName, femaleName, savedPairs);
  const allOffspring = savedPairs.flatMap((p) => getBabies(p).map((b, idx) => ({ ...b, pairId: p.id, babyIndex: idx, father: p.maleName, mother: p.femaleName, ageDays: getAgeDays(b.comeDate) })));
  const moultingBabies = allOffspring.filter((b) => b.ageDays === null || b.ageDays <= 104);
  const adultPigeons = allOffspring.filter((b) => b.ageDays !== null && b.ageDays > 104 && !b.promotedToBreeder);
  const cardStyle = (mode) => ({ ...s.statCard, cursor: "pointer", border: viewMode === mode ? "2px solid #059669" : "1px solid #e2e8f0", background: viewMode === mode ? "#ecfdf5" : "#fff" });

  return (
    <>
      <div style={{ ...s.card, marginBottom: 14 }}>
        <input type="text" placeholder="Search pigeon name or ring to check pedigree & siblings..." value={search} onChange={(e) => setSearch(e.target.value)} style={s.input} />
        {pedigreeMatches.map((m, idx) => (
          <div key={m.uniqueKey || idx} style={{ ...s.pedigreeBox, marginTop: 8, borderColor: m.isBreeding ? "#ef4444" : "#059669", color: "#0f172a" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
              <strong style={{ color: "#064e3b", fontSize: 14 }}>{m.name} ({m.gender})</strong>
              <span style={{ ...s.ageBadge, background: m.isBreeding ? "#dc2626" : "#059669" }}>{m.statusBadge}</span>
            </div>
            <div style={{ fontSize: 12, marginTop: 4 }}><strong>Father:</strong> {m.father} | <strong>Mother:</strong> {m.mother} | <strong>Date:</strong> {m.comeDate || "N/A"}</div>
          </div>
        ))}
      </div>

      <div style={s.statsGrid}>
        <div onClick={() => setViewMode("roster")} style={cardStyle("roster")}><div style={s.statLabel}>Males & Females</div><div style={{ ...s.statVal, fontSize: 18, marginTop: 8 }}>View Roster</div></div>
        <div onClick={() => setViewMode("all")} style={cardStyle("all")}><div style={s.statLabel}>Active Pairs</div><div style={s.statVal}>{activePairs.length}</div></div>
        <div onClick={() => setViewMode("babies")} style={cardStyle("babies")}><div style={s.statLabel}>Baby Pigeons (0-104d)</div><div style={{ ...s.statVal, color: "#0284c7" }}>{moultingBabies.length}</div></div>
        <div onClick={() => setViewMode("adults")} style={cardStyle("adults")}><div style={s.statLabel}>Adult Pigeons (&gt;104d)</div><div style={{ ...s.statVal, color: "#059669" }}>{adultPigeons.length}</div></div>
      </div>

      {viewMode === "all" && (
        <section style={s.card}>
          <h3 style={{ margin: "0 0 12px" }}>+ New Breeding Pair</h3>
          <form onSubmit={handleSavePair} style={s.col}>
            <div style={s.row}>
              <input type="text" list="male-list" placeholder="Male (Father) Name / Ring" value={maleName} onChange={(e) => setMaleName(e.target.value)} style={s.input} />
              <datalist id="male-list">{rosterMales.map((b, i) => <option key={b.id || i} value={b.name} />)}</datalist>
              <input type="text" list="female-list" placeholder="Female (Mother) Name / Ring" value={femaleName} onChange={(e) => setFemaleName(e.target.value)} style={s.input} />
              <datalist id="female-list">{rosterFemales.map((b, i) => <option key={b.id || i} value={b.name} />)}</datalist>
            </div>
            {relationAlert && <div style={{ padding: "8px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, background: relationAlert.startsWith("SAFE") ? "#ecfdf5" : "#fef3c7", color: relationAlert.startsWith("SAFE") ? "#065f46" : "#b45309" }}>{relationAlert}</div>}
            <input type="date" value={pairingDate} onChange={(e) => setPairingDate(e.target.value)} style={s.input} />
            <button type="submit" style={s.greenBtn}>Save Breeding Pair</button>
          </form>
        </section>
      )}

      {viewMode === "roster"
        ? <BirdsRoster userId={user.uid} loftBirds={activeLoftBirds} savedPairs={savedPairs} onRenameBird={handleRenamePigeon} onMoveToTrash={handleMoveToTrash} />
        : <RecordsList userId={user.uid} viewMode={viewMode} savedPairs={activePairs} allPairs={savedPairs} moultingBabies={moultingBabies} adultPigeons={adultPigeons} onDelete={handleDeletePair} onSaveAdult={handleSaveAdult} onRenamePigeon={handleRenamePigeon} onDeletePigeon={handleDeletePigeon} />}

      <section style={{ ...s.card, marginTop: 16, border: "1px solid #fde68a", background: "#fffbeb" }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#92400e", marginBottom: 8 }}>Recently Deleted ({trashBirds.length}) • Auto-deletes after 30 days</div>
        {trashBirds.length === 0 ? (
          <div style={{ fontSize: 12, color: "#78716c" }}>No deleted pigeons in the last 30 days.</div>
        ) : (
          <div style={{ display: "grid", gap: 6 }}>
            {trashBirds.map((item) => {
              const daysLeft = Math.max(1, Math.ceil((THIRTY_DAYS_MS - (Date.now() - (item.deletedAtMs || Date.now()))) / 86400000));
              const label = item.source === "pair" ? "Pair" : item.source === "roster" ? "Roster" : item.source === "adult" ? "Adult" : "Baby";
              return (
                <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px", background: "#fff", borderRadius: 6, border: "1px solid #fef3c7", fontSize: 12 }}>
                  <span><strong>{item.name}</strong> ({label}) • <span style={{ color: "#b45309" }}>{daysLeft}d left</span></span>
                  <button type="button" onClick={() => handleRestoreFromTrash(item)} style={{ ...s.greenBtn, padding: "4px 10px", fontSize: 11 }}>Restore</button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
