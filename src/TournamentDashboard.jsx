import React, { useState, useEffect, useMemo } from "react";
import { getFirestore, collection, addDoc, updateDoc, doc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { s } from "./styles.js";

function getLocalToday() {
  return new Date().toLocaleDateString("en-CA");
}

function formatDuration(ms) {
  if (!ms || ms <= 0) return "0h 00m";
  const totalMins = Math.floor(ms / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hrs}h ${String(mins).padStart(2, "0")}m`;
}

function formatClock(ms) {
  if (!ms) return "--:--";
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function combineDateAndTime(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const d = new Date(`${dateStr}T${timeStr}:00`);
  return isNaN(d.getTime()) ? null : d.getTime();
}

function getGpsLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: Number(pos.coords.latitude.toFixed(5)), lng: Number(pos.coords.longitude.toFixed(5)) }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 5000 }
    );
  });
}

function getDistanceMeters(gps1, gps2) {
  if (!gps1 || !gps2) return 0;
  const R = 6371000;
  const dLat = ((gps2.lat - gps1.lat) * Math.PI) / 180;
  const dLng = ((gps2.lng - gps1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((gps1.lat * Math.PI) / 180) * Math.cos((gps2.lat * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function calculateLoftScore(loft) {
  if (!loft.releaseMs) return { totalMs: 0, countedBirds: 0, arrivedBirds: 0 };
  let totalMs = 0;
  let countedBirds = 0;
  let arrivedBirds = 0;
  (loft.birds || []).forEach((b) => {
    if (b.landedMs) arrivedBirds += 1;
    if (b.status === "counted" && b.landedMs && b.landedMs > loft.releaseMs) {
      totalMs += b.landedMs - loft.releaseMs;
      countedBirds += 1;
    }
  });
  return { totalMs, countedBirds, arrivedBirds };
}

function getRankedLofts(tourney) {
  if (!tourney) return [];
  return [...(tourney.lofts || [])]
    .map((l) => ({ ...l, ...calculateLoftScore(l) }))
    .sort((a, b) => b.totalMs - a.totalMs);
}

function getTournamentPhase(t, todayStr) {
  if (!t) return "upcoming";
  if (t.status === "completed" || (t.date && t.date < todayStr)) return "ended";
  if (t.date === todayStr) return "live";
  if (t.registrationEndDate && todayStr <= t.registrationEndDate) return "reg_open";
  return "upcoming";
}

export default function TournamentDashboard({ user }) {
  const db = getFirestore();
  const todayStr = getLocalToday();
  const currentYear = todayStr.slice(0, 4);

  const [tournaments, setTournaments] = useState([]);
  const [selectedYear, setSelectedYear] = useState("LIVE");
  const [selectedId, setSelectedId] = useState("");
  const [showOrganiseBox, setShowOrganiseBox] = useState(false);
  const [viewTab, setViewTab] = useState("board");
  const [expandedLoftId, setExpandedLoftId] = useState("");

  const [tName, setTName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgPhone, setOrgPhone] = useState("");
  const [tDate, setTDate] = useState(todayStr);
  const [regEndDate, setRegEndDate] = useState(todayStr);
  const [releaseTime, setReleaseTime] = useState("06:00");
  const [borderTime, setBorderTime] = useState("13:00");
  const [endTime, setEndTime] = useState("18:00");
  const [birdsPerLoft, setBirdsPerLoft] = useState(9);
  const [prize1, setPrize1] = useState("");
  const [prize2, setPrize2] = useState("");
  const [prize3, setPrize3] = useState("");

  const [loftName, setLoftName] = useState("");
  const [refereeName, setRefereeName] = useState("");
  const [refereePin, setRefereePin] = useState("");
  const [birdRingsInput, setBirdRingsInput] = useState("");

  const [unlockedLoftId, setUnlockedLoftId] = useState("");
  const [pinAttempt, setPinAttempt] = useState("");
  const [busy, setBusy] = useState(false);


    useEffect(() => {
    return onSnapshot(collection(db, "tournaments"), (snap) => {
      setTournaments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [db]);

  const availableYears = useMemo(() => {
    const years = new Set([currentYear, String(Number(currentYear) + 1)]);
    tournaments.forEach((t) => {
      if (t.date && t.date.length >= 4) years.add(t.date.slice(0, 4));
    });
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [tournaments, currentYear]);

  const visibleTournaments = useMemo(() => {
    return tournaments.filter((t) => {
      const phase = getTournamentPhase(t, todayStr);
      if (selectedYear === "LIVE") {
        return phase === "live" || phase === "reg_open" || phase === "upcoming" || t.organizerUid === user?.uid;
      }
      const tYear = t.date ? t.date.slice(0, 4) : currentYear;
      return tYear === selectedYear;
    });
  }, [tournaments, selectedYear, todayStr, user?.uid, currentYear]);

  const activeTourney = visibleTournaments.find((t) => t.id === selectedId) || visibleTournaments[0] || null;
  const activePhase = getTournamentPhase(activeTourney, todayStr);
  const isOrganizer = activeTourney?.organizerUid === user?.uid;
  const canRegisterLofts = isOrganizer && activeTourney && todayStr <= (activeTourney.registrationEndDate || activeTourney.date) && activePhase !== "ended";

  const handleCreateTourney = async (e) => {
    e.preventDefault();
    if (!tName.trim() || !orgName.trim() || !orgPhone.trim()) return alert("Fill Tournament Name, Organiser Name, and Phone Number.");
    if (regEndDate > tDate) return alert("Registration End Date cannot be after Match Date.");
    const count = Math.max(1, Number(birdsPerLoft) || 9);

    const docRef = await addDoc(collection(db, "tournaments"), {
      name: tName.trim(),
      organizerName: orgName.trim(),
      organizerPhone: orgPhone.trim(),
      date: tDate,
      registrationEndDate: regEndDate,
      releaseTime,
      borderTime,
      endTime,
      birdsPerLoft: count,
      prizePool: {
        first: prize1.trim() || "Trophy",
        second: prize2.trim() || "Trophy",
        third: prize3.trim() || "Trophy"
      },
      organizerUid: user.uid,
      organizerEmail: user.email || "",
      lofts: [],
      auditLogs: [],
      createdAt: serverTimestamp()
    });

    setSelectedYear("LIVE");
    setSelectedId(docRef.id);
    setTName("");
    setShowOrganiseBox(false);
    setViewTab("lofts");
  };

  const handleAddLoft = async (e) => {
    e.preventDefault();
    if (!canRegisterLofts) return alert("Registration is closed and locked!");
    if (!loftName.trim() || !refereePin.trim()) return alert("Enter Loft Name and a 4-digit Munsif PIN.");
    const count = activeTourney.birdsPerLoft || 9;
    const rawRings = birdRingsInput.split(",").map((r) => r.trim()).filter(Boolean);
    const birds = Array.from({ length: count }, (_, idx) => ({
      slot: idx + 1,
      ring: rawRings[idx] || `Pigeon ${idx + 1}`,
      landedMs: null,
      status: "waiting"
    }));
    const newLoft = {
      id: "loft_" + Date.now(),
      loftName: loftName.trim(),
      refereeName: refereeName.trim() || "Munsif",
      refereePin: refereePin.trim(),
      releaseMs: null,
      releaseGps: null,
      birds
    };
    await updateDoc(doc(db, "tournaments", activeTourney.id), {
      lofts: [...(activeTourney.lofts || []), newLoft]
    });
    setLoftName("");
    setRefereeName("");
    setRefereePin("");
    setBirdRingsInput("");
  };

  const handleReleaseLoft = async (loft) => {
    if (loft.releaseMs || busy) return;
    if (activePhase !== "live") return alert(`Release is locked until Match Day (${activeTourney.date})!`);
    if (!window.confirm(`Confirm OFFICIAL RELEASE for ${loft.loftName} right now? GPS & Time will lock permanently.`)) return;

    setBusy(true);
    const nowMs = Date.now();
    const gps = await getGpsLocation();
    const gpsText = gps ? `GPS: ${gps.lat}, ${gps.lng}` : "GPS: Off";

    const updatedLofts = (activeTourney.lofts || []).map((l) =>
      l.id === loft.id ? { ...l, releaseMs: nowMs, releaseGps: gps, birds: l.birds.map((b) => ({ ...b, status: "flying" })) } : l
    );
    const logEntry = `${formatClock(nowMs)} — ${loft.loftName} RELEASED (Munsif: ${loft.refereeName} • ${gpsText})`;

    await updateDoc(doc(db, "tournaments", activeTourney.id), {
      lofts: updatedLofts,
      auditLogs: [logEntry, ...(activeTourney.auditLogs || [])]
    });
    setBusy(false);
  };

  const handleLandBird = async (loft, birdSlot, markMissing = false) => {
    if (!loft.releaseMs || busy) return alert("Release the loft first!");
    const targetBird = loft.birds.find((b) => b.slot === birdSlot);
    if (!targetBird || targetBird.landedMs || targetBird.status === "missing") return;

    const label = markMissing ? "MISSING / DISQUALIFIED" : "LANDED NOW";
    if (!window.confirm(`Lock ${targetBird.ring} (${loft.loftName}) as ${label}? Cannot be edited later.`)) return;

    setBusy(true);
    const nowMs = Date.now();
    const gps = await getGpsLocation();
    const dist = getDistanceMeters(loft.releaseGps, gps);
    const gpsMismatch = loft.releaseGps && gps && dist > 50;
    const gpsText = gps ? `GPS: ${gps.lat}, ${gps.lng}${gpsMismatch ? ` [ALERT: ${dist}m away!]` : " [Verified Roof]"}` : "GPS: Off";

    const borderMs = combineDateAndTime(activeTourney.date, activeTourney.borderTime);
    const endMs = combineDateAndTime(activeTourney.date, activeTourney.endTime);

    let finalStatus = "counted";
    if (markMissing) finalStatus = "missing";
    else if (borderMs && nowMs < borderMs) finalStatus = "early";
    else if (endMs && nowMs > endMs) finalStatus = "late";

    const updatedLofts = (activeTourney.lofts || []).map((l) =>
      l.id !== loft.id
        ? l
        : {
            ...l,
            birds: l.birds.map((b) =>
              b.slot === birdSlot ? { ...b, landedMs: markMissing ? null : nowMs, landedGps: gps, gpsMismatch, status: finalStatus } : b
            )
          }
    );

    const logEntry = `${formatClock(nowMs)} — ${loft.loftName} (${targetBird.ring}) → ${finalStatus.toUpperCase()} (Munsif: ${loft.refereeName} • ${gpsText})`;
    await updateDoc(doc(db, "tournaments", activeTourney.id), {
      lofts: updatedLofts,
      auditLogs: [logEntry, ...(activeTourney.auditLogs || [])]
    });
    setBusy(false);
  };

  const rankedLofts = getRankedLofts(activeTourney);
  const topThreeLofts = rankedLofts.slice(0, 3);
  const birdSlots = activeTourney ? Array.from({ length: activeTourney.birdsPerLoft || 9 }, (_, i) => i + 1) : [];
  const selectedLoftDetail = rankedLofts.find((l) => l.id === expandedLoftId) || null;

  const subTabStyle = (tab) => ({
    flex: 1,
    padding: "8px 6px",
    borderRadius: 8,
    border: viewTab === tab ? "2px solid #059669" : "1px solid #cbd5e1",
    background: viewTab === tab ? "#059669" : "#fff",
    color: viewTab === tab ? "#fff" : "#0f172a",
    fontWeight: 700,
    fontSize: 12,
    cursor: "pointer"
  });


    return (
    <div>
      {/* HEADER + ORGANISE BUTTON + YEAR SLICER */}
      <section style={{ ...s.card, marginBottom: 14, borderColor: "#059669" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444", display: "inline-block" }} />
              <h2 style={{ margin: 0, fontSize: 18, color: "#064e3b" }}>Live Tournament</h2>
            </div>
            <span style={{ fontSize: 12, color: "#64748b" }}>Tap any tournament box to view live standings & results</span>
          </div>

          <button
            type="button"
            onClick={() => setShowOrganiseBox((prev) => !prev)}
            style={{ ...s.greenBtn, padding: "8px 14px", fontSize: 12, background: showOrganiseBox ? "#0f172a" : "#059669" }}
          >
            {showOrganiseBox ? "Close Form" : "+ Organise New Tournament"}
          </button>
        </div>

        {/* YEAR & LIVE SLICER */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 12, paddingTop: 10, borderTop: "1px solid #e2e8f0" }}>
          <button
            type="button"
            onClick={() => {
              setSelectedYear("LIVE");
              setSelectedId("");
              setUnlockedLoftId("");
              setExpandedLoftId("");
            }}
            style={{
              padding: "5px 12px",
              borderRadius: 999,
              border: selectedYear === "LIVE" ? "2px solid #dc2626" : "1px solid #cbd5e1",
              background: selectedYear === "LIVE" ? "#dc2626" : "#f8fafc",
              color: selectedYear === "LIVE" ? "#fff" : "#0f172a",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer"
            }}
          >
            Live & Upcoming
          </button>

          {availableYears.map((yr) => {
            const active = selectedYear === yr;
            return (
              <button
                key={yr}
                type="button"
                onClick={() => {
                  setSelectedYear(yr);
                  setSelectedId("");
                  setUnlockedLoftId("");
                  setExpandedLoftId("");
                }}
                style={{
                  padding: "5px 12px",
                  borderRadius: 999,
                  border: active ? "2px solid #059669" : "1px solid #cbd5e1",
                  background: active ? "#059669" : "#f8fafc",
                  color: active ? "#fff" : "#0f172a",
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer"
                }}
              >
                {yr}
              </button>
            );
          })}
        </div>

        {/* ORGANISE NEW TOURNAMENT FORM (PERMANENTLY LOCKED ONCE SUBMITTED) */}
        {showOrganiseBox && (
          <div style={{ marginTop: 12, padding: 12, background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 10 }}>
            <h3 style={{ margin: "0 0 4px", fontSize: 15, color: "#064e3b" }}>Organise New Flying Tournament</h3>
            <div style={{ fontSize: 11, color: "#b45309", fontWeight: 700, marginBottom: 10 }}>
              Note: Once launched, tournament rules & prizes lock permanently (cannot be edited).
            </div>

            <form onSubmit={handleCreateTourney} style={s.col}>
              <input type="text" placeholder="Tournament Name (e.g. Tral High-Flyer Cup 2026)" value={tName} onChange={(e) => setTName(e.target.value)} required style={s.input} />

              <div style={s.row}>
                <input type="text" placeholder="Organiser Full Name" value={orgName} onChange={(e) => setOrgName(e.target.value)} required style={s.input} />
                <input type="tel" placeholder="Organiser Phone Number" value={orgPhone} onChange={(e) => setOrgPhone(e.target.value)} required style={s.input} />
              </div>

              <div style={s.row}>
                <div style={{ flex: 1 }}>
                  <label style={s.label}>Match Start Date</label>
                  <input type="date" value={tDate} onChange={(e) => setTDate(e.target.value)} required style={s.input} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={s.label}>Registration End Date</label>
                  <input type="date" value={regEndDate} onChange={(e) => setRegEndDate(e.target.value)} required style={s.input} />
                </div>
              </div>

              <div style={s.row}>
                <div style={{ flex: 1 }}>
                  <label style={s.label}>Release Time</label>
                  <input type="time" value={releaseTime} onChange={(e) => setReleaseTime(e.target.value)} required style={s.input} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={s.label}>Border Line (Min Cutoff)</label>
                  <input type="time" value={borderTime} onChange={(e) => setBorderTime(e.target.value)} required style={s.input} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={s.label}>End Time (Final Cutoff)</label>
                  <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required style={s.input} />
                </div>
              </div>

              <div>
                <label style={s.label}>Birds Participating per Loft (Default 9)</label>
                <input type="number" min="1" max="50" value={birdsPerLoft} onChange={(e) => setBirdsPerLoft(e.target.value)} required style={s.input} />
              </div>

              <div style={s.row}>
                <input type="text" placeholder="1st Prize (e.g. ₹50,000 + Cup)" value={prize1} onChange={(e) => setPrize1(e.target.value)} required style={s.input} />
                <input type="text" placeholder="2nd Prize (e.g. ₹25,000)" value={prize2} onChange={(e) => setPrize2(e.target.value)} required style={s.input} />
                <input type="text" placeholder="3rd Prize (e.g. ₹10,000)" value={prize3} onChange={(e) => setPrize3(e.target.value)} required style={s.input} />
              </div>

              <button type="submit" style={s.greenBtn}>Lock & Launch Tournament</button>
            </form>
          </div>
        )}

        {/* TOURNAMENT BOXES (SHOWS PHONE, PRIZE POOL, PARTICIPANTS, AUTO LIVE ON MATCH DAY & WINNER WHEN ENDED) */}
        {visibleTournaments.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13, marginTop: 12, marginBottom: 0 }}>
            No tournaments found for <strong>{selectedYear}</strong>.
          </p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 10, marginTop: 12 }}>
            {visibleTournaments.map((t) => {
              const isSelected = activeTourney?.id === t.id;
              const phase = getTournamentPhase(t, todayStr);
              const tRanked = getRankedLofts(t);
              const winner = tRanked[0] || null;
              const totalLofts = (t.lofts || []).length;

              const badgeStyle =
                phase === "live"
                  ? { bg: "#fee2e2", color: "#dc2626", text: "● LIVE NOW" }
                  : phase === "reg_open"
                  ? { bg: "#dcfce7", color: "#166534", text: "REG OPEN" }
                  : phase === "ended"
                  ? { bg: "#e2e8f0", color: "#334155", text: "ENDED" }
                  : { bg: "#fef3c7", color: "#b45309", text: "LOCKED / UPCOMING" };

              return (
                <div
                  key={t.id}
                  onClick={() => {
                    setSelectedId(t.id);
                    setUnlockedLoftId("");
                    setExpandedLoftId("");
                    setViewTab("board");
                  }}
                  style={{
                    padding: "12px",
                    borderRadius: 10,
                    border: isSelected ? "2px solid #059669" : "1px solid #cbd5e1",
                    background: isSelected ? "#ecfdf5" : "#fff",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
                    <strong style={{ fontSize: 14, color: "#064e3b" }}>{t.name}</strong>
                    <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 6px", borderRadius: 4, background: badgeStyle.bg, color: badgeStyle.color, whiteSpace: "nowrap" }}>
                      {badgeStyle.text}
                    </span>
                  </div>

                  <div style={{ fontSize: 11, color: "#334155", marginTop: 6 }}>
                    <div><strong>Organiser:</strong> {t.organizerName || "Host"} • <strong>Ph:</strong> {t.organizerPhone || "N/A"}</div>
                    <div><strong>Match Date:</strong> {t.date} • <strong>Participants:</strong> {totalLofts} Lofts ({t.birdsPerLoft} Birds)</div>
                  </div>

                  {t.prizePool && (
                    <div style={{ marginTop: 6, padding: "5px 8px", background: "#f8fafc", borderRadius: 6, border: "1px solid #e2e8f0", fontSize: 11, color: "#0f172a" }}>
                      <strong>1st:</strong> {t.prizePool.first} • <strong>2nd:</strong> {t.prizePool.second} • <strong>3rd:</strong> {t.prizePool.third}
                    </div>
                  )}

                  {phase === "ended" && winner && (


                        {/* STANDINGS TABLE (AUTO-SORTED BY LINE TOTAL) */}
      {activeTourney && viewTab === "board" && (
        <section style={{ ...s.card, marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
            <div>
              <h3 style={{ margin: 0 }}>Standings — {activeTourney.name}</h3>
              <span style={{ fontSize: 11, color: "#64748b" }}>
                Sorted automatically by highest Line Total • Tap any Loft Name for full bird details
              </span>
            </div>
            <button type="button" onClick={() => window.print()} style={{ ...s.darkBtn, padding: "6px 12px", fontSize: 12 }}>
              Print / Save PDF
            </button>
          </div>

          {rankedLofts.length === 0 ? (
            <p style={{ color: "#64748b", fontSize: 13 }}>No lofts registered yet.</p>
          ) : (
            <div style={{ overflowX: "auto", border: "1px solid #cbd5e1", borderRadius: 8 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 720 }}>
                <thead>
                  <tr style={{ background: "#064e3b", color: "#fff", textAlign: "left" }}>
                    <th style={{ padding: "8px 10px", position: "sticky", left: 0, background: "#064e3b", zIndex: 2 }}>
                      Rank &amp; Loft
                    </th>
                    {birdSlots.map((slot) => (
                      <th key={slot} style={{ padding: "8px 10px", textAlign: "center", whiteSpace: "nowrap" }}>
                        Pigeon {slot}
                      </th>
                    ))}
                    <th style={{ padding: "8px 10px", textAlign: "center", whiteSpace: "nowrap", background: "#047857" }}>
                      Arrived
                    </th>
                    <th style={{ padding: "8px 10px", textAlign: "right", whiteSpace: "nowrap", background: "#065f46" }}>
                      Line Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rankedLofts.map((loft, idx) => {
                    const isSelected = expandedLoftId === loft.id;
                    const birdsByArrival = [...(loft.birds || [])].sort((a, b) => {
                      if (a.landedMs && b.landedMs) return a.landedMs - b.landedMs;
                      if (a.landedMs) return -1;
                      if (b.landedMs) return 1;
                      return a.slot - b.slot;
                    });

                    return (
                      <React.Fragment key={loft.id}>
                        <tr
                          style={{
                            borderBottom: "1px solid #e2e8f0",
                            background: idx === 0 ? "#fefce8" : isSelected ? "#ecfdf5" : idx % 2 === 0 ? "#fff" : "#f8fafc"
                          }}
                        >
                          <td
                            onClick={() => setExpandedLoftId(isSelected ? "" : loft.id)}
                            style={{
                              padding: "8px 10px",
                              fontWeight: 700,
                              color: "#064e3b",
                              cursor: "pointer",
                              position: "sticky",
                              left: 0,
                              background: idx === 0 ? "#fefce8" : isSelected ? "#ecfdf5" : idx % 2 === 0 ? "#fff" : "#f8fafc",
                              textDecoration: "underline",
                              whiteSpace: "nowrap"
                            }}
                          >
                            #{idx + 1} {loft.loftName}
                          </td>

                          {birdSlots.map((slot, colIdx) => {
                            const b = birdsByArrival[colIdx];
                            if (!b) return <td key={slot} style={{ padding: "8px", textAlign: "center" }}>--</td>;
                            const flightMs = b.landedMs && loft.releaseMs ? b.landedMs - loft.releaseMs : 0;
                            return (
                              <td key={slot} style={{ padding: "6px 10px", textAlign: "center", whiteSpace: "nowrap" }}>
                                {b.landedMs ? (
                                  <>
                                    <div style={{ fontWeight: 800, color: b.status === "counted" ? "#059669" : "#dc2626" }}>
                                      {formatDuration(flightMs)}
                                    </div>
                                    <div style={{ fontSize: 10, color: "#475569" }}>
                                      {b.ring} • {formatClock(b.landedMs)} {b.status !== "counted" ? `(${b.status.toUpperCase()})` : ""}
                                    </div>
                                    {b.gpsMismatch && (
                                      <div style={{ fontSize: 9, fontWeight: 800, color: "#dc2626" }}>GPS MISMATCH</div>
                                    )}
                                  </>
                                ) : (
                                  <span style={{ color: b.status === "missing" ? "#dc2626" : "#94a3b8", fontSize: 11 }}>
                                    {b.status === "missing" ? "MISSING" : b.status === "flying" ? "Flying..." : "--"}
                                  </span>
                                )}
                              </td>
                            );
                          })}

                          <td style={{ padding: "8px 10px", textAlign: "center", fontWeight: 700, color: "#0f172a", whiteSpace: "nowrap" }}>
                            {loft.arrivedBirds} / {activeTourney.birdsPerLoft}
                          </td>

                          <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 800, fontSize: 13, color: "#064e3b", whiteSpace: "nowrap" }}>
                            {formatDuration(loft.totalMs)}
                          </td>
                        </tr>

                        {isSelected && selectedLoftDetail && (
                          <tr style={{ background: "#f0fdf4" }}>
                            <td colSpan={birdSlots.length + 3} style={{ padding: "10px 12px" }}>
                              <div style={{ fontSize: 12, fontWeight: 700, color: "#064e3b", marginBottom: 6 }}>
                                {selectedLoftDetail.loftName} — Release: {formatClock(selectedLoftDetail.releaseMs)} • Munsif: {selectedLoftDetail.refereeName}
                              </div>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                {(selectedLoftDetail.birds || []).map((b) => (
                                  <div key={b.slot} style={{ background: "#fff", border: "1px solid #bbf7d0", borderRadius: 6, padding: "4px 8px", fontSize: 11 }}>
                                    <strong>#{b.slot} {b.ring}:</strong>{" "}
                                    {b.landedMs
                                      ? `${formatClock(b.landedMs)} (${formatDuration(b.landedMs - selectedLoftDetail.releaseMs)}) [${b.status.toUpperCase()}]`
                                      : b.status.toUpperCase()}
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* LOFT REGISTRATION (LOCKED AFTER REGISTRATION END DATE) & MUNSIF CONTROLS */}
      {activeTourney && viewTab === "lofts" && (
        <>
          {isOrganizer && (
            <section style={{ ...s.card, marginBottom: 16 }}>
              {canRegisterLofts ? (
                <>
                  <h3 style={{ margin: "0 0 4px" }}>+ Register Participating Loft</h3>
                  <div style={{ fontSize: 11, color: "#64748b", marginBottom: 10 }}>
                    Open until <strong>{activeTourney.registrationEndDate || activeTourney.date}</strong> • Total Participants: <strong>{(activeTourney.lofts || []).length}</strong>
                  </div>
                  <form onSubmit={handleAddLoft} style={s.col}>
                    <div style={s.row}>
                      <input type="text" placeholder="Loft Name" value={loftName} onChange={(e) => setLoftName(e.target.value)} required style={s.input} />
                      <input type="text" placeholder="Munsif (Referee) Name" value={refereeName} onChange={(e) => setRefereeName(e.target.value)} required style={s.input} />
                    </div>
                    <div style={s.row}>
                      <input type="text" placeholder="Secret 4-Digit Munsif PIN" value={refereePin} onChange={(e) => setRefereePin(e.target.value)} required style={s.input} />
                      <input type="text" placeholder={`Pigeon Names comma-separated (${activeTourney.birdsPerLoft} birds)`} value={birdRingsInput} onChange={(e) => setBirdRingsInput(e.target.value)} style={s.input} />
                    </div>
                    <button type="submit" style={s.greenBtn}>Add Loft (Locks Immediately)</button>
                  </form>
                </>
              ) : (
                <div style={{ padding: 10, background: "#fef3c7", border: "1px solid #fcd34d", borderRadius: 8, fontSize: 12, color: "#92400e", fontWeight: 700 }}>
                  Registration Closed &amp; Locked ({(activeTourney.lofts || []).length} Total Participants). No edits or new lofts allowed.
                </div>
              )}
            </section>
          )}

          <section style={{ ...s.card, marginBottom: 16 }}>

