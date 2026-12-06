import React, { useState, useEffect } from "react";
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
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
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

export default function TournamentDashboard({ user }) {
  const db = getFirestore();
  const [tournaments, setTournaments] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [viewTab, setViewTab] = useState("board");

  const [tName, setTName] = useState("");
  const [tDate, setTDate] = useState(new Date().toISOString().slice(0, 10));
  const [birdsPerLoft, setBirdsPerLoft] = useState(7);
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
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setTournaments(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    });
  }, [db, selectedId]);

  const activeTourney = tournaments.find((t) => t.id === selectedId) || tournaments[0] || null;
  const isOrganizer = activeTourney?.organizerUid === user?.uid;

  const handleCreateTourney = async (e) => {
    e.preventDefault();
    if (!tName.trim()) return alert("Enter tournament name.");
    const count = Math.max(1, Number(birdsPerLoft) || 7);
    const docRef = await addDoc(collection(db, "tournaments"), {
      name: tName.trim(),
      date: tDate,
      birdsPerLoft: count,
      borderTime,
      endTime,
      organizerUid: user.uid,
      organizerEmail: user.email || "",
      lofts: [],
      auditLogs: [],
      createdAt: serverTimestamp()
    });
    setSelectedId(docRef.id);
    setTName("");
    setViewTab("lofts");
  };

  const handleAddLoft = async (e) => {
    e.preventDefault();
    if (!activeTourney) return;
    if (!loftName.trim() || !refereePin.trim()) return alert("Enter Loft Name and a 4-digit Referee PIN.");
    const count = activeTourney.birdsPerLoft || 7;
    const rawRings = birdRingsInput.split(",").map((r) => r.trim()).filter(Boolean);
    const birds = Array.from({ length: count }, (_, idx) => ({
      slot: idx + 1,
      ring: rawRings[idx] || `Bird #${idx + 1}`,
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
      l.id === loft.id
        ? { ...l, releaseMs: nowMs, releaseGps: gps, birds: l.birds.map((b) => ({ ...b, status: "flying" })) }
        : l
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
    if (markMissing) {
      finalStatus = "missing";
    } else if (borderMs && nowMs < borderMs) {
      finalStatus = "early";
    } else if (endMs && nowMs > endMs) {
      finalStatus = "late";
    }

    const updatedLofts = (activeTourney.lofts || []).map((l) => {
      if (l.id !== loft.id) return l;
      return {
        ...l,
        birds: l.birds.map((b) =>
          b.slot === birdSlot
            ? { ...b, landedMs: markMissing ? null : nowMs, landedGps: gps, status: finalStatus }
            : b
        )
      };
    });

    const logEntry = `${formatClock(nowMs)} — ${loft.loftName} (${targetBird.ring}) → ${finalStatus.toUpperCase()} (Munsif: ${loft.refereeName} • ${gpsText})`;

    await updateDoc(doc(db, "tournaments", activeTourney.id), {
      lofts: updatedLofts,
      auditLogs: [logEntry, ...(activeTourney.auditLogs || [])]
    });
    setBusy(false);
  };

  const calculateLoftScore = (loft) => {
    if (!loft.releaseMs) return { totalMs: 0, countedBirds: 0 };
    let totalMs = 0;
    let countedBirds = 0;
    (loft.birds || []).forEach((b) => {
      if (b.status === "counted" && b.landedMs && b.landedMs > loft.releaseMs) {
        totalMs += b.landedMs - loft.releaseMs;
        countedBirds += 1;
      }
    });
    return { totalMs, countedBirds };
  };

  const rankedLofts = activeTourney
    ? [...(activeTourney.lofts || [])]
        .map((l) => ({ ...l, ...calculateLoftScore(l) }))
        .sort((a, b) => b.totalMs - a.totalMs)
    : [];

  const handlePrintPdf = () => {
    window.print();
  };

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
      {tournaments.length > 0 && (
        <section style={{ ...s.card, marginBottom: 14, borderColor: "#059669" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div style={{ flex: 1 }}>
              <label style={s.label}>Select Live Tournament</label>
              <select value={activeTourney?.id || ""} onChange={(e) => { setSelectedId(e.target.value); setUnlockedLoftId(""); }} style={s.input}>
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.date} • {t.birdsPerLoft} Birds)</option>
                ))}
              </select>
            </div>
            {isOrganizer && (
              <button
                type="button"
                onClick={async () => {
                  if (window.confirm("Delete this entire tournament?")) await deleteDoc(doc(db, "tournaments", activeTourney.id));
                }}
                style={{ ...s.logoutBtn, color: "#dc2626", borderColor: "#fecaca", marginTop: 18 }}
              >
                Delete
              </button>
            )}
          </div>

          {activeTourney && (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10, padding: "8px 10px", background: "#ecfdf5", borderRadius: 8, fontSize: 12, color: "#064e3b" }}>
              <span><strong>Birds/Loft:</strong> {activeTourney.birdsPerLoft}</span>
              <span>• <strong>Release:</strong> Individual Loft Time</span>
              <span>• <strong>Border Time:</strong> {activeTourney.borderTime}</span>
              <span>• <strong>End Time:</strong> {activeTourney.endTime}</span>
            </div>
          )}

          <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
            <button type="button" onClick={() => setViewTab("board")} style={subTabStyle("board")}>Leaderboard ({rankedLofts.length})</button>
            <button type="button" onClick={() => setViewTab("lofts")} style={subTabStyle("lofts")}>Referee & Lofts</button>
            <button type="button" onClick={() => setViewTab("audit")} style={subTabStyle("audit")}>Match Log ({activeTourney?.auditLogs?.length || 0})</button>
          </div>
        </section>
      )}

      {activeTourney && viewTab === "board" && (
        <section style={{ ...s.card, marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>Official Standings — {activeTourney.name}</h3>
            <button type="button" onClick={handlePrintPdf} style={{ ...s.darkBtn, padding: "6px 12px", fontSize: 12 }}>
              Print / Save PDF Result
            </button>
          </div>

          {rankedLofts.length === 0 ? (
            <p style={{ color: "#64748b", fontSize: 13 }}>No lofts added yet. Go to "Referee & Lofts" to register lofts.</p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {rankedLofts.map((loft, idx) => (
                <div key={loft.id} style={{ padding: 12, borderRadius: 8, border: idx === 0 ? "2px solid #059669" : "1px solid #cbd5e1", background: idx === 0 ? "#f0fdf4" : "#fff" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <strong style={{ fontSize: 15, color: "#064e3b" }}>#{idx + 1} {loft.loftName}</strong>
                      <div style={{ fontSize: 12, color: "#64748b" }}>
                        Release: <strong>{formatClock(loft.releaseMs)}</strong> • Munsif: {loft.refereeName}
                        {loft.releaseGps && ` • GPS Verified`}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 800, fontSize: 17, color: "#059669" }}>{formatDuration(loft.totalMs)}</div>
                      <div style={{ fontSize: 11, color: "#475569" }}>{loft.countedBirds}/{activeTourney.birdsPerLoft} Counted</div>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                    {(loft.birds || []).map((b) => {
                      const flightMs = b.landedMs && loft.releaseMs ? b.landedMs - loft.releaseMs : 0;
                      const bg = b.status === "counted" ? "#dcfce7" : b.status === "early" || b.status === "late" || b.status === "missing" ? "#fee2e2" : "#f1f5f9";
                      const col = b.status === "counted" ? "#166534" : b.status === "early" || b.status === "late" || b.status === "missing" ? "#991b1b" : "#334155";
                      return (
                        <span key={b.slot} style={{ fontSize: 11, padding: "4px 8px", borderRadius: 6, background: bg, color: col, fontWeight: 700 }}>
                          {b.ring}:{" "}
                          {b.status === "counted" && `${formatClock(b.landedMs)} (${formatDuration(flightMs)})`}
                          {b.status === "early" && `EARLY (${formatClock(b.landedMs)})`}
                          {b.status === "late" && `LATE (${formatClock(b.landedMs)})`}
                          {b.status === "missing" && "MISSING"}
                          {b.status === "flying" && "FLYING..."}
                          {b.status === "waiting" && "WAITING"}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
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
                  <input type="text" placeholder={`Ring/Stamp IDs comma-separated (${activeTourney.birdsPerLoft} birds)`} value={birdRingsInput} onChange={(e) => setBirdRingsInput(e.target.value)} style={s.input} />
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
