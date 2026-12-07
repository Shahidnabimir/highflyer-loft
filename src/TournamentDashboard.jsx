```jsx
import React, { useState, useEffect, useMemo } from "react";
import { getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { s } from "./styles.js";
import TournamentForm from "./TournamentForm.jsx";
import TournamentBoard from "./TournamentBoard.jsx";
import TournamentControls from "./TournamentControls.jsx";
import { getLocalToday, formatDuration, formatClock, combineDateAndTime, getGpsLocation, getDistanceMeters, getRankedLofts, getTournamentPhase } from "./tournamentUtils.js";

export default function TournamentDashboard({ user }) {
  const db = getFirestore();
  const todayStr = getLocalToday();
  const currentYear = todayStr.slice(0, 4);

  const [tournaments, setTournaments] = useState([]);
  const [selectedYear, setSelectedYear] = useState("LIVE");
  const [selectedId, setSelectedId] = useState("");
  const [showOrganiseBox, setShowOrganiseBox] = useState(false);
  const [isEditingTourney, setIsEditingTourney] = useState(false);
  const [viewTab, setViewTab] = useState("board");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return onSnapshot(collection(db, "tournaments"), (snap) => {
      setTournaments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [db]);

  const availableYears = useMemo(() => {
    const years = new Set([currentYear, String(Number(currentYear) + 1)]);
    tournaments.forEach((t) => { if (t.date && t.date.length >= 4) years.add(t.date.slice(0, 4)); });
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [tournaments, currentYear]);

  const visibleTournaments = useMemo(() => {
    return tournaments.filter((t) => {
      const phase = getTournamentPhase(t, todayStr);
      if (selectedYear === "LIVE") return phase === "live" || phase === "reg_open" || phase === "upcoming" || t.organizerUid === user?.uid;
      return (t.date ? t.date.slice(0, 4) : currentYear) === selectedYear;
    });
  }, [tournaments, selectedYear, todayStr, user?.uid, currentYear]);

  const activeTourney = visibleTournaments.find((t) => t.id === selectedId) || visibleTournaments[0] || null;
  const activePhase = getTournamentPhase(activeTourney, todayStr);
  const isOrganizer = activeTourney?.organizerUid === user?.uid;
  const canRegisterLofts = isOrganizer && activeTourney && todayStr <= (activeTourney.registrationEndDate || activeTourney.date) && activePhase !== "ended";
  const rankedLofts = getRankedLofts(activeTourney);

  const handleCreateTourney = async (formData) => {
    const docRef = await addDoc(collection(db, "tournaments"), {
      ...formData, organizerUid: user.uid, organizerEmail: user.email || "", lofts: [], auditLogs: [], createdAt: serverTimestamp()
    });
    setSelectedYear("LIVE");
    setSelectedId(docRef.id);
    setShowOrganiseBox(false);
    setViewTab("lofts");
  };

  const handleUpdateTourney = async (formData) => {
    if (!canRegisterLofts) return alert("Registration date has passed; tournament can no longer be edited.");
    await updateDoc(doc(db, "tournaments", activeTourney.id), formData);
    setIsEditingTourney(false);
  };

  const handleDeleteTourney = async () => {
    if (!canRegisterLofts) return alert("Registration date has passed; tournament cannot be deleted.");
    if (!window.confirm(`Delete "${activeTourney.name}" permanently?`)) return;
    await deleteDoc(doc(db, "tournaments", activeTourney.id));
    setSelectedId("");
  };

  const handleSaveLoft = async ({ editingLoftId, loftName, refereeName, refereePin, birdRingsInput }) => {
    if (!canRegisterLofts) { alert("Registration is closed!"); return false; }
    if (!loftName.trim()) { alert("Enter Loft Name."); return false; }
    const count = activeTourney.birdsPerLoft || 9;
    const rawRings = birdRingsInput.split(",").map((r) => r.trim()).filter(Boolean);
    const birds = Array.from({ length: count }, (_, idx) => ({ slot: idx + 1, ring: rawRings[idx] || `Pigeon ${idx + 1}`, landedMs: null, status: "waiting" }));
    const hasMunsif = Boolean(refereeName.trim() && refereePin.trim());

    if (editingLoftId) {
      const updated = (activeTourney.lofts || []).map((l) =>
        l.id === editingLoftId ? { ...l, loftName: loftName.trim(), refereeName: refereeName.trim(), refereePin: refereePin.trim(), munsifLocked: hasMunsif, birds } : l
      );
      await updateDoc(doc(db, "tournaments", activeTourney.id), { lofts: updated });
    } else {
      const newLoft = { id: "loft_" + Date.now(), loftName: loftName.trim(), refereeName: refereeName.trim(), refereePin: refereePin.trim(), munsifLocked: hasMunsif, releaseMs: null, releaseGps: null, birds };
      await updateDoc(doc(db, "tournaments", activeTourney.id), { lofts: [...(activeTourney.lofts || []), newLoft] });
    }
    return true;
  };

  const handleDeleteLoft = async (loft) => {
    if (!canRegisterLofts) return alert("Registration is closed; lofts cannot be removed.");
    if (!window.confirm(`Remove ${loft.loftName} from this tournament?`)) return;
    await updateDoc(doc(db, "tournaments", activeTourney.id), { lofts: (activeTourney.lofts || []).filter((l) => l.id !== loft.id) });
  };

  const handleLockMunsif = async (loft, mName, mPin) => {
    if (!mName.trim() || !mPin.trim()) return alert("Enter both Munsif Name and 4-digit PIN.");
    if (!window.confirm(`Lock ${mName.trim()} as Munsif for ${loft.loftName}? Once selected, Munsif cannot be removed or changed.`)) return;
    const updated = (activeTourney.lofts || []).map((l) =>
      l.id === loft.id ? { ...l, refereeName: mName.trim(), refereePin: mPin.trim(), munsifLocked: true } : l
    );
    const logEntry = `${formatClock(Date.now())} — Munsif ${mName.trim()} LOCKED for ${loft.loftName}`;
    await updateDoc(doc(db, "tournaments", activeTourney.id), { lofts: updated, auditLogs: [logEntry, ...(activeTourney.auditLogs || [])] });
  };

  const handleReleaseLoft = async (loft) => {
    if (loft.releaseMs || busy) return;
    if (activePhase !== "live") return alert(`Release is locked until Match Day (${activeTourney.date})!`);
    if (!window.confirm(`Confirm OFFICIAL RELEASE for ${loft.loftName} right now?`)) return;
    setBusy(true);
    const nowMs = Date.now();
    const gps = await getGpsLocation();
    const updatedLofts = (activeTourney.lofts || []).map((l) => (l.id === loft.id ? { ...l, releaseMs: nowMs, releaseGps: gps, birds: l.birds.map((b) => ({ ...b, status: "flying" })) } : l));
    const logEntry = `${formatClock(nowMs)} — ${loft.loftName} RELEASED (Munsif: ${loft.refereeName} • ${gps ? `GPS: ${gps.lat}, ${gps.lng}` : "GPS: Off"})`;
    await updateDoc(doc(db, "tournaments", activeTourney.id), { lofts: updatedLofts, auditLogs: [logEntry, ...(activeTourney.auditLogs || [])] });
    setBusy(false);
  };

  const handleLandBird = async (loft, birdSlot, markMissing = false) => {
    if (!loft.releaseMs || busy) return alert("Release the loft first!");
    const targetBird = loft.birds.find((b) => b.slot === birdSlot);
    if (!targetBird || targetBird.landedMs || targetBird.status === "missing") return;
    if (!window.confirm(`Lock ${targetBird.ring} (${loft.loftName}) as ${markMissing ? "MISSING" : "LANDED NOW"}?`)) return;
    setBusy(true);
    const nowMs = Date.now();
    const gps = await getGpsLocation();
    const dist = getDistanceMeters(loft.releaseGps, gps);
    const gpsMismatch = loft.releaseGps && gps && dist > 50;
    const borderMs = combineDateAndTime(activeTourney.date, activeTourney.borderTime);
    const endMs = combineDateAndTime(activeTourney.date, activeTourney.endTime);
    const finalStatus = markMissing ? "missing" : borderMs && nowMs < borderMs ? "early" : endMs && nowMs > endMs ? "late" : "counted";
    const updatedLofts = (activeTourney.lofts || []).map((l) =>
      l.id !== loft.id ? l : { ...l, birds: l.birds.map((b) => (b.slot === birdSlot ? { ...b, landedMs: markMissing ? null : nowMs, landedGps: gps, gpsMismatch, status: finalStatus } : b)) }
    );
    const logEntry = `${formatClock(nowMs)} — ${loft.loftName} (${targetBird.ring}) → ${finalStatus.toUpperCase()} (Munsif: ${loft.refereeName})`;
    await updateDoc(doc(db, "tournaments", activeTourney.id), { lofts: updatedLofts, auditLogs: [logEntry, ...(activeTourney.auditLogs || [])] });
    setBusy(false);
  };

  const subTabStyle = (tab) => ({ flex: 1, padding: "8px 6px", borderRadius: 8, border: viewTab === tab ? "2px solid #059669" : "1px solid #cbd5e1", background: viewTab === tab ? "#059669" : "#fff", color: viewTab === tab ? "#fff" : "#0f172a", fontWeight: 700, fontSize: 12, cursor: "pointer" });

  return (
    <div>
      <section style={{ ...s.card, marginBottom: 14, borderColor: "#059669" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444", display: "inline-block" }} />
              <h2 style={{ margin: 0, fontSize: 18, color: "#064e3b" }}>Live Tournament</h2>
            </div>
            <span style={{ fontSize: 12, color: "#64748b" }}>Tap any tournament box to view live standings &amp; results</span>
          </div>
          <button type="button" onClick={() => { setShowOrganiseBox((p) => !p); setIsEditingTourney(false); }} style={{ ...s.greenBtn, padding: "8px 14px", fontSize: 12, background: showOrganiseBox ? "#0f172a" : "#059669" }}>
            {showOrganiseBox ? "Close Form" : "+ Organise New Tournament"}
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 12, paddingTop: 10, borderTop: "1px solid #e2e8f0" }}>
