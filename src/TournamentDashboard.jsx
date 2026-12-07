import React, { useState, useEffect, useMemo } from "react";
import { getFirestore, collection, addDoc, updateDoc, doc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { s } from "./styles.js";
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
  const [viewTab, setViewTab] = useState("board");
  const [busy, setBusy] = useState(false);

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

  const handleCreateTourney = async (e) => {
    e.preventDefault();
    if (!tName.trim() || !orgName.trim() || !orgPhone.trim()) return alert("Fill Tournament Name, Organiser Name, and Phone Number.");
    if (regEndDate > tDate) return alert("Registration End Date cannot be after Match Date.");
    const docRef = await addDoc(collection(db, "tournaments"), {
      name: tName.trim(), organizerName: orgName.trim(), organizerPhone: orgPhone.trim(),
      date: tDate, registrationEndDate: regEndDate, releaseTime, borderTime, endTime,
      birdsPerLoft: Math.max(1, Number(birdsPerLoft) || 9),
      prizePool: { first: prize1.trim() || "Trophy", second: prize2.trim() || "Trophy", third: prize3.trim() || "Trophy" },
      organizerUid: user.uid, organizerEmail: user.email || "", lofts: [], auditLogs: [], createdAt: serverTimestamp()
    });
    setSelectedYear("LIVE");
    setSelectedId(docRef.id);
    setTName("");
    setShowOrganiseBox(false);
    setViewTab("lofts");
  };

  const handleAddLoft = async (loftName, refereeName, refereePin, birdRingsInput) => {
    if (!canRegisterLofts) { alert("Registration is closed and locked!"); return false; }
    if (!loftName.trim() || !refereePin.trim()) { alert("Enter Loft Name and a 4-digit Munsif PIN."); return false; }
    const count = activeTourney.birdsPerLoft || 9;
    const rawRings = birdRingsInput.split(",").map((r) => r.trim()).filter(Boolean);
    const birds = Array.from({ length: count }, (_, idx) => ({ slot: idx + 1, ring: rawRings[idx] || `Pigeon ${idx + 1}`, landedMs: null, status: "waiting" }));
    const newLoft = { id: "loft_" + Date.now(), loftName: loftName.trim(), refereeName: refereeName.trim() || "Munsif", refereePin: refereePin.trim(), releaseMs: null, releaseGps: null, birds };
    await updateDoc(doc(db, "tournaments", activeTourney.id), { lofts: [...(activeTourney.lofts || []), newLoft] });
    return true;
  };

  const handleReleaseLoft = async (loft) => {
    if (loft.releaseMs || busy) return;
    if (activePhase !== "live") return alert(`Release is locked until Match Day (${activeTourney.date})!`);
    if (!window.confirm(`Confirm OFFICIAL RELEASE for ${loft.loftName} right now? GPS & Time will lock permanently.`)) return;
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
    if (!window.confirm(`Lock ${targetBird.ring} (${loft.loftName}) as ${markMissing ? "MISSING" : "LANDED NOW"}? Cannot be edited later.`)) return;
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
    const logEntry = `${formatClock(nowMs)} — ${loft.loftName} (${targetBird.ring}) → ${finalStatus.toUpperCase()} (Munsif: ${loft.refereeName} • ${gps ? `GPS: ${gps.lat}, ${gps.lng}${gpsMismatch ? ` [ALERT: ${dist}m away!]` : " [Verified Roof]"}` : "GPS: Off"})`;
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
          <button type="button" onClick={() => setShowOrganiseBox((p) => !p)} style={{ ...s.greenBtn, padding: "8px 14px", fontSize: 12, background: showOrganiseBox ? "#0f172a" : "#059669" }}>
            {showOrganiseBox ? "Close Form" : "+ Organise New Tournament"}
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 12, paddingTop: 10, borderTop: "1px solid #e2e8f0" }}>
          <button type="button" onClick={() => { setSelectedYear("LIVE"); setSelectedId(""); }} style={{ padding: "5px 12px", borderRadius: 999, border: selectedYear === "LIVE" ? "2px solid #dc2626" : "1px solid #cbd5e1", background: selectedYear === "LIVE" ? "#dc2626" : "#f8fafc", color: selectedYear === "LIVE" ? "#fff" : "#0f172a", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
            Live &amp; Upcoming
          </button>
          {availableYears.map((yr) => (
            <button key={yr} type="button" onClick={() => { setSelectedYear(yr); setSelectedId(""); }} style={{ padding: "5px 12px", borderRadius: 999, border: selectedYear === yr ? "2px solid #059669" : "1px solid #cbd5e1", background: selectedYear === yr ? "#059669" : "#f8fafc", color: selectedYear === yr ? "#fff" : "#0f172a", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
              {yr}
            </button>
          ))}
        </div>

        {showOrganiseBox && (
          <div style={{ marginTop: 12, padding: 12, background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 10 }}>
            <h3 style={{ margin: "0 0 4px", fontSize: 15, color: "#064e3b" }}>Organise New Flying Tournament</h3>
            <div style={{ fontSize: 11, color: "#b45309", fontWeight: 700, marginBottom: 10 }}>Once launched, rules &amp; prizes lock permanently (cannot be edited).</div>
            <form onSubmit={handleCreateTourney} style={s.col}>
              <input type="text" placeholder="Tournament Name (e.g. Tral High-Flyer Cup 2026)" value={tName} onChange={(e) => setTName(e.target.value)} required style={s.input} />
              <div style={s.row}>
                <input type="text" placeholder="Organiser Full Name" value={orgName} onChange={(e) => setOrgName(e.target.value)} required style={s.input} />
                <input type="tel" placeholder="Organiser Phone Number" value={orgPhone} onChange={(e) => setOrgPhone(e.target.value)} required style={s.input} />
              </div>
              <div style={s.row}>
                <div style={{ flex: 1 }}><label style={s.label}>Match Start Date</label><input type="date" value={tDate} onChange={(e) => setTDate(e.target.value)} required style={s.input} /></div>
                <div style={{ flex: 1 }}><label style={s.label}>Registration End Date</label><input type="date" value={regEndDate} onChange={(e) => setRegEndDate(e.target.value)} required style={s.input} /></div>
              </div>
              <div style={s.row}>
                <div style={{ flex: 1 }}><label style={s.label}>Release Time</label><input type="time" value={releaseTime} onChange={(e) => setReleaseTime(e.target.value)} required style={s.input} /></div>
                <div style={{ flex: 1 }}><label style={s.label}>Border Line</label><input type="time" value={borderTime} onChange={(e) => setBorderTime(e.target.value)} required style={s.input} /></div>
                <div style={{ flex: 1 }}><label style={s.label}>End Time</label><input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required style={s.input} /></div>
              </div>
              <div><label style={s.label}>Birds Participating per Loft (Default 9)</label><input type="number" min="1" max="50" value={birdsPerLoft} onChange={(e) => setBirdsPerLoft(e.target.value)} required style={s.input} /></div>
              <div style={s.row}>
                <input type="text" placeholder="1st Prize" value={prize1} onChange={(e) => setPrize1(e.target.value)} required style={s.input} />
                <input type="text" placeholder="2nd Prize" value={prize2} onChange={(e) => setPrize2(e.target.value)} required style={s.input} />
                <input type="text" placeholder="3rd Prize" value={prize3} onChange={(e) => setPrize3(e.target.value)} required style={s.input} />
              </div>
              <button type="submit" style={s.greenBtn}>Lock &amp; Launch Tournament</button>
            </form>
          </div>
        )}

        {visibleTournaments.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13, marginTop: 12, marginBottom: 0 }}>No tournaments found for <strong>{selectedYear}</strong>.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 10, marginTop: 12 }}>
            {visibleTournaments.map((t) => {
              const isSelected = activeTourney?.id === t.id;
              const phase = getTournamentPhase(t, todayStr);
              const winner = getRankedLofts(t)[0] || null;
              const badge = phase === "live" ? { bg: "#fee2e2", color: "#dc2626", text: "LIVE NOW" } : phase === "reg_open" ? { bg: "#dcfce7", color: "#166534", text: "REG OPEN" } : phase === "ended" ? { bg: "#e2e8f0", color: "#334155", text: "ENDED" } : { bg: "#fef3c7", color: "#b45309", text: "UPCOMING" };
              return (
                <div key={t.id} onClick={() => { setSelectedId(t.id); setViewTab("board"); }} style={{ padding: 12, borderRadius: 10, border: isSelected ? "2px solid #059669" : "1px solid #cbd5e1", background: isSelected ? "#ecfdf5" : "#fff", cursor: "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
                    <strong style={{ fontSize: 14, color: "#064e3b" }}>{t.name}</strong>
                    <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 6px", borderRadius: 4, background: badge.bg, color: badge.color, whiteSpace: "nowrap" }}>{badge.text}</span>
                  </div>
                  <div style={{ fontSize: 11, color: "#334155", marginTop: 6 }}>
                    <div><strong>Organiser:</strong> {t.organizerName || "Host"} • <strong>Ph:</strong> {t.organizerPhone || "N/A"}</div>
                    <div><strong>Match Date:</strong> {t.date} • <strong>Participants:</strong> {(t.lofts || []).length} Lofts ({t.birdsPerLoft} Birds)</div>
                  </div>
                  {t.prizePool && (
                    <div style={{ marginTop: 6, padding: "5px 8px", background: "#f8fafc", borderRadius: 6, border: "1px solid #e2e8f0", fontSize: 11 }}>
                      <strong>1st:</strong> {t.prizePool.first} • <strong>2nd:</strong> {t.prizePool.second} • <strong>3rd:</strong> {t.prizePool.third}
                    </div>
                  )}
                  {phase === "ended" && winner && (
                    <div style={{ marginTop: 8, padding: "6px 8px", background: "#fefce8", border: "1px solid #fde047", borderRadius: 6, fontSize: 11, color: "#854d0e", fontWeight: 700 }}>
                      1st Position Holder: {winner.loftName} ({formatDuration(winner.totalMs)})
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {activeTourney && (
        <section style={{ ...s.card, marginBottom: 14 }}>
          <h3 style={{ margin: 0, color: "#064e3b" }}>{activeTourney.name}</h3>
          <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
            <strong>Organiser:</strong> {activeTourney.organizerName} ({activeTourney.organizerPhone}) • <strong>Participants:</strong> {(activeTourney.lofts || []).length} Lofts
          </div>
          <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
            <strong>Release:</strong> {activeTourney.releaseTime || "--:--"} • <strong>Border:</strong> {activeTourney.borderTime} • <strong>End:</strong> {activeTourney.endTime} • <strong>Reg Ends:</strong> {activeTourney.registrationEndDate || activeTourney.date}
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
            <button type="button" onClick={() => setViewTab("board")} style={subTabStyle("board")}>Standings ({rankedLofts.length})</button>
            <button type="button" onClick={() => setViewTab("lofts")} style={subTabStyle("lofts")}>{canRegisterLofts ? "Add Lofts & Munsif" : "Munsif Roof Login"}</button>
            <button type="button" onClick={() => setViewTab("audit")} style={subTabStyle("audit")}>Match Log ({activeTourney?.auditLogs?.length || 0})</button>
          </div>
        </section>
      )}

      {activeTourney && viewTab === "board" && <TournamentBoard activeTourney={activeTourney} activePhase={activePhase} rankedLofts={rankedLofts} />}

      {activeTourney && (viewTab === "lofts" || viewTab === "audit") && (
        <TournamentControls
          activeTourney={activeTourney}
          activePhase={activePhase}
          viewTab={viewTab}
          isOrganizer={isOrganizer}
          canRegisterLofts={canRegisterLofts}
          busy={busy}
          onAddLoft={handleAddLoft}
          onReleaseLoft={handleReleaseLoft}
          onLandBird={handleLandBird}
        />
      )}
