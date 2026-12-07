import React, { useState, useEffect, useMemo } from "react";
import { getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { s } from "./styles.js";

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
      (pos) => resolve({ lat: pos.coords.latitude.toFixed(5), lng: pos.coords.longitude.toFixed(5) }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 5000 }
    );
  });
}

function isTournamentLive(t) {
  if (!t || t.status === "completed") return false;
  const todayStr = new Date().toISOString().slice(0, 10);
  const endMs = combineDateAndTime(t.date, t.endTime);
  if (endMs && Date.now() > endMs + 2 * 60 * 60 * 1000) return false;
  if (t.date && t.date < todayStr) return false;
  return true;
}

export default function TournamentDashboard({ user }) {
  const db = getFirestore();
  const currentYear = String(new Date().getFullYear());

  const [tournaments, setTournaments] = useState([]);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedId, setSelectedId] = useState("");
  const [showOrganiseBox, setShowOrganiseBox] = useState(false);
  const [viewTab, setViewTab] = useState("board");
  const [expandedLoftId, setExpandedLoftId] = useState("");

  const [tName, setTName] = useState("");
  const [tDate, setTDate] = useState(new Date().toISOString().slice(0, 10));
  const [birdsPerLoft, setBirdsPerLoft] = useState(9);
  const [borderTime, setBorderTime] = useState("13:00");
  const [endTime, setEndTime] = useState("18:00");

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
      const tYear = t.date ? t.date.slice(0, 4) : currentYear;
      if (tYear !== selectedYear) return false;
      const isOwner = t.organizerUid === user?.uid;
      return isOwner || isTournamentLive(t);
    });
  }, [tournaments, selectedYear, user?.uid, currentYear]);

  const activeTourney = visibleTournaments.find((t) => t.id === selectedId) || visibleTournaments[0] || null;
  const isOrganizer = activeTourney?.organizerUid === user?.uid;


  const handleCreateTourney = async (e) => {
    e.preventDefault();
    if (!tName.trim()) return alert("Enter tournament name.");
    const count = Math.max(1, Number(birdsPerLoft) || 9);
    const docRef = await addDoc(collection(db, "tournaments"), {
      name: tName.trim(),
      date: tDate,
      birdsPerLoft: count,
      borderTime,
      endTime,
      status: "live",
      organizerUid: user.uid,
      organizerEmail: user.email || "",
      lofts: [],
      auditLogs: [],
      createdAt: serverTimestamp()
    });
    setSelectedYear(tDate.slice(0, 4));
    setSelectedId(docRef.id);
    setTName("");
    setShowOrganiseBox(false);
    setViewTab("lofts");
  };

  const handleAddLoft = async (e) => {
    e.preventDefault();
    if (!activeTourney) return;
    if (!loftName.trim() || !refereePin.trim()) return alert("Enter Loft Name and a 4-digit Referee PIN.");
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
    if (!window.confirm(`Confirm OFFICIAL RELEASE for ${loft.loftName} right now? GPS & Server Time will lock permanently.`)) return;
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
    if (!loft.releaseMs || busy) return alert("Release the loft first before logging landings!");
    const targetBird = loft.birds.find((b) => b.slot === birdSlot);
    if (!targetBird || targetBird.landedMs || targetBird.status === "missing") return;
    const label = markMissing ? "MISSING / DISQUALIFIED" : "LANDED NOW";
    if (!window.confirm(`Lock ${targetBird.ring} (${loft.loftName}) as ${label}? Cannot be edited later.`)) return;
    setBusy(true);
    const nowMs = Date.now();
    const gps = await getGpsLocation();
    const gpsText = gps ? `GPS: ${gps.lat}, ${gps.lng}` : "GPS: Off";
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
              b.slot === birdSlot ? { ...b, landedMs: markMissing ? null : nowMs, landedGps: gps, status: finalStatus } : b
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

  const calculateLoftScore = (loft) => {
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
  };

  const rankedLofts = activeTourney
    ? [...(activeTourney.lofts || [])].map((l) => ({ ...l, ...calculateLoftScore(l) })).sort((a, b) => b.totalMs - a.totalMs)
    : [];

  const topThreeLofts = rankedLofts.slice(0, 3);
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
  const birdSlots = activeTourney ? Array.from({ length: activeTourney.birdsPerLoft || 9 }, (_, i) => i + 1) : [];
  const selectedLoftDetail = rankedLofts.find((l) => l.id === expandedLoftId) || null;


  return (
    <div>
      <section style={{ ...s.card, marginBottom: 14, borderColor: "#059669" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444", display: "inline-block" }} />
              <h2 style={{ margin: 0, fontSize: 18, color: "#064e3b" }}>Live Tournament</h2>
            </div>
            <span style={{ fontSize: 12, color: "#64748b" }}>Tap any tournament below to view live loft standings</span>
          </div>

          <button
            type="button"
            onClick={() => setShowOrganiseBox((prev) => !prev)}
            style={{ ...s.greenBtn, padding: "8px 14px", fontSize: 12, background: showOrganiseBox ? "#0f172a" : "#059669" }}
          >
            {showOrganiseBox ? "Close Form" : "+ Organise New Tournament"}
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 12, paddingTop: 10, borderTop: "1px solid #e2e8f0" }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", marginRight: 4 }}>Year:</span>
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

        {showOrganiseBox && (
          <div style={{ marginTop: 12, padding: 12, background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 10 }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 15, color: "#064e3b" }}>Organise New Flying Tournament</h3>
            <form onSubmit={handleCreateTourney} style={s.col}>
              <input type="text" placeholder="Tournament Name (e.g. Tral High-Flyer Cup 2026)" value={tName} onChange={(e) => setTName(e.target.value)} required style={s.input} />
              <div style={s.row}>
                <div style={{ flex: 1 }}>
                  <label style={s.label}>Match Date</label>
                  <input type="date" value={tDate} onChange={(e) => setTDate(e.target.value)} required style={s.input} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={s.label}>Birds Participating (Default 9)</label>
                  <input type="number" min="1" max="50" value={birdsPerLoft} onChange={(e) => setBirdsPerLoft(e.target.value)} required style={s.input} />
                </div>
              </div>
              <div style={s.row}>
                <div style={{ flex: 1 }}>
                  <label style={s.label}>Border Time (Min Cutoff)</label>
                  <input type="time" value={borderTime} onChange={(e) => setBorderTime(e.target.value)} required style={s.input} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={s.label}>End Time (Final Cutoff)</label>
                  <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required style={s.input} />
                </div>
              </div>
              <button type="submit" style={s.greenBtn}>Launch Live Tournament</button>
            </form>
          </div>
        )}

        {visibleTournaments.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13, marginTop: 12, marginBottom: 0 }}>
            No live tournaments underway for <strong>{selectedYear}</strong>.
          </p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 8, marginTop: 12 }}>
            {visibleTournaments.map((t) => {
              const isSelected = activeTourney?.id === t.id;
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
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: isSelected ? "2px solid #059669" : "1px solid #cbd5e1",
                    background: isSelected ? "#ecfdf5" : "#fff",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
                    <strong style={{ fontSize: 13, color: "#064e3b" }}>{t.name}</strong>
                    <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 6px", borderRadius: 4, background: "#dcfce7", color: "#166534" }}>LIVE</span>
                  </div>
                  <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>
                    {t.date} • {(t.lofts || []).length} Lofts • {t.birdsPerLoft} Birds
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>


            {activeTourney && (
        <section style={{ ...s.card, marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <h3 style={{ margin: 0, color: "#064e3b" }}>{activeTourney.name}</h3>
              <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                <strong>Participating Birds:</strong> {activeTourney.birdsPerLoft} • <strong>Border:</strong> {activeTourney.borderTime} • <strong>End:</strong> {activeTourney.endTime}
              </div>
            </div>
            {isOrganizer && (
              <button
                type="button"
                onClick={async () => {
                  if (window.confirm("Delete this entire tournament?")) await deleteDoc(doc(db, "tournaments", activeTourney.id));
                }}
                style={{ ...s.logoutBtn, color: "#dc2626", borderColor: "#fecaca" }}
              >
                Delete
              </button>
            )}
          </div>

          <div style={{ marginTop: 12, padding: 10, borderRadius: 10, background: "linear-gradient(135deg, #064e3b 0%, #047857 100%)", color: "#fff" }}>
            <div style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5, color: "#a7f3d0", marginBottom: 8 }}>
              Live Top 3 Position Holders
            </div>
            {topThreeLofts.length === 0 ? (
              <div style={{ fontSize: 12, color: "#ecfdf5" }}>Waiting for lofts and bird arrivals...</div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8 }}>
                {topThreeLofts.map((loft, index) => {
                  const medals = ["1st Place", "2nd Place", "3rd Place"];
                  const badgeBg = index === 0 ? "#fbbf24" : index === 1 ? "#e2e8f0" : "#fdba74";
                  return (
                    <div
                      key={loft.id}
                      style={{
                        background: "rgba(255, 255, 255, 0.12)",
                        border: index === 0 ? "1px solid #fbbf24" : "1px solid rgba(255,255,255,0.2)",
                        borderRadius: 8,
                        padding: "8px 10px"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 6px", borderRadius: 4, background: badgeBg, color: "#0f172a" }}>
                          {medals[index]}
                        </span>
                        <span style={{ fontSize: 11, color: "#d1fae5", fontWeight: 700 }}>
                          {loft.arrivedBirds}/{activeTourney.birdsPerLoft} Arrived
                        </span>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {loft.loftName}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#fde68a", marginTop: 2 }}>
                        Line Total: {formatDuration(loft.totalMs)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
            <button type="button" onClick={() => setViewTab("board")} style={subTabStyle("board")}>
              Live Standings ({rankedLofts.length})
            </button>
            <button type="button" onClick={() => setViewTab("lofts")} style={subTabStyle("lofts")}>
              {isOrganizer ? "Manage Lofts & Referee" : "Referee Login"}
            </button>
            <button type="button" onClick={() => setViewTab("audit")} style={subTabStyle("audit")}>
              Match Log ({activeTourney?.auditLogs?.length || 0})
            </button>
          </div>
        </section>
      )}


            {activeTourney && viewTab === "board" && (
        <section style={{ ...s.card, marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
            <div>
              <h3 style={{ margin: 0 }}>Live Standings — {activeTourney.name}</h3>
              <span style={{ fontSize: 11, color: "#64748b" }}>
                Automatically ranked by highest Line Total • Tap any Loft Name to inspect bird details
              </span>
            </div>
            <button type="button" onClick={() => window.print()} style={{ ...s.darkBtn, padding: "6px 12px", fontSize: 12 }}>
              Print / Save PDF
            </button>
          </div>

          {rankedLofts.length === 0 ? (
            <p style={{ color: "#64748b", fontSize: 13 }}>No lofts participating yet.</p>
          ) : (
            <div style={{ overflowX: "auto", border: "1px solid #cbd5e1", borderRadius: 8 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 720 }}>
                <thead>
                  <tr style={{ background: "#064e3b", color: "#fff", textAlign: "left" }}>
                    <th style={{ padding: "8px 10px", position: "sticky", left: 0, background: "#064e3b", zIndex: 2 }}>
                      Rank & Loft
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



            {activeTourney && viewTab === "lofts" && (
        <>
          {isOrganizer && (
            <section style={{ ...s.card, marginBottom: 16 }}>
              <h3 style={{ margin: "0 0 10px" }}>+ Register Loft & Referee PIN</h3>
              <form onSubmit={handleAddLoft} style={s.col}>
                <div style={s.row}>
                  <input type="text" placeholder="Loft Name" value={loftName} onChange={(e) => setLoftName(e.target.value)} required style={s.input} />
                  <input type="text" placeholder="Referee (Munsif) Name" value={refereeName} onChange={(e) => setRefereeName(e.target.value)} required style={s.input} />
                </div>
                <div style={s.row}>
                  <input type="text" placeholder="Secret 4-Digit Referee PIN" value={refereePin} onChange={(e) => setRefereePin(e.target.value)} required style={s.input} />
                  <input type="text" placeholder={`Pigeon Names comma-separated (${activeTourney.birdsPerLoft} birds)`} value={birdRingsInput} onChange={(e) => setBirdRingsInput(e.target.value)} style={s.input} />
                </div>
                <button type="submit" style={s.greenBtn}>Add Loft to Tournament</button>
              </form>
            </section>
          )}

          <section style={{ ...s.card, marginBottom: 16 }}>
            <h3 style={{ margin: "0 0 12px" }}>Referee Controls (GPS & Server Clock)</h3>
            {(activeTourney.lofts || []).length === 0 ? (
              <p style={{ color: "#64748b", fontSize: 13 }}>No lofts registered yet.</p>
            ) : (
              (activeTourney.lofts || []).map((loft) => {
                const isUnlocked = isOrganizer || unlockedLoftId === loft.id;
                return (
                  <div key={loft.id} style={{ padding: 12, borderRadius: 8, border: "1px solid #cbd5e1", marginBottom: 12, background: "#f8fafc" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <div>
                        <strong style={{ fontSize: 15, color: "#064e3b" }}>{loft.loftName}</strong>
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                          Munsif: {loft.refereeName} • Release: <strong>{formatClock(loft.releaseMs)}</strong>
                        </div>
                      </div>

                      {!isUnlocked ? (
                        <div style={{ display: "flex", gap: 6 }}>
                          <input
                            type="password"
                            placeholder="Referee PIN"
                            value={pinAttempt}
                            onChange={(e) => setPinAttempt(e.target.value)}
                            style={{ ...s.input, width: 110, padding: "5px 8px", fontSize: 12 }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (pinAttempt.trim() === loft.refereePin) {
                                setUnlockedLoftId(loft.id);
                                setPinAttempt("");
                              } else {
                                alert("Wrong Referee PIN!");
                              }
                            }}
                            style={{ ...s.darkBtn, padding: "5px 10px", fontSize: 12 }}
                          >
                            Unlock
                          </button>
                        </div>
                      ) : (
                        !loft.releaseMs && (
                          <button type="button" disabled={busy} onClick={() => handleReleaseLoft(loft)} style={{ ...s.greenBtn, padding: "6px 14px", fontSize: 12 }}>
                            {busy ? "Locking GPS..." : `Release All ${activeTourney.birdsPerLoft} Birds Now`}
                          </button>
                        )
                      )}
                    </div>

                    {isUnlocked && loft.releaseMs && (
                      <div style={{ display: "grid", gap: 6, marginTop: 10, paddingTop: 10, borderTop: "1px solid #e2e8f0" }}>
                        {(loft.birds || []).map((b) => {
                          const isDone = Boolean(b.landedMs) || b.status === "missing";
                          return (
                            <div key={b.slot} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "6px 10px", borderRadius: 6, border: "1px solid #e2e8f0" }}>
                              <strong style={{ fontSize: 13 }}>{b.slot}. {b.ring}</strong>
                              {isDone ? (
                                <span style={{ fontSize: 12, fontWeight: 700, color: b.status === "counted" ? "#059669" : "#dc2626" }}>
                                  {b.status.toUpperCase()} {b.landedMs ? `at ${formatClock(b.landedMs)}` : ""}
                                </span>
                              ) : (
                                <div style={{ display: "flex", gap: 6 }}>
                                  <button type="button" disabled={busy} onClick={() => handleLandBird(loft, b.slot, false)} style={{ ...s.greenBtn, padding: "4px 10px", fontSize: 11 }}>
                                    Landed Now
                                  </button>
                                  <button type="button" disabled={busy} onClick={() => handleLandBird(loft, b.slot, true)} style={{ ...s.logoutBtn, color: "#dc2626", borderColor: "#fecaca", padding: "4px 8px", fontSize: 11 }}>
                                    Missing
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>
        </>
      )}

      {activeTourney && viewTab === "audit" && (
        <section style={{ ...s.card, marginBottom: 16 }}>
          <h3 style={{ margin: "0 0 10px" }}>Tamper-Proof Match Activity & GPS Log</h3>
          {(activeTourney.auditLogs || []).length === 0 ? (
            <p style={{ color: "#64748b", fontSize: 13 }}>No releases or landings logged yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 6 }}>
              {activeTourney.auditLogs.map((log, i) => (
                <div key={i} style={{ fontSize: 12, padding: "8px 10px", background: "#f8fafc", borderRadius: 6, border: "1px solid #e2e8f0", color: "#0f172a" }}>
                  {log}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
