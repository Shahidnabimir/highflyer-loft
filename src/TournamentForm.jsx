import React, { useState } from "react";
import { s } from "./styles.js";
import { getLocalToday } from "./tournamentUtils.js";

export default function TournamentForm({ initialData, onSubmit, onCancel }) {
  const todayStr = getLocalToday();
  const isEdit = Boolean(initialData);

  const [tName, setTName] = useState(initialData?.name || "");
  const [orgName, setOrgName] = useState(initialData?.organizerName || "");
  const [orgPhone, setOrgPhone] = useState(initialData?.organizerPhone || "");
  const [tDate, setTDate] = useState(initialData?.date || todayStr);
  const [regEndDate, setRegEndDate] = useState(initialData?.registrationEndDate || todayStr);
  const [releaseTime, setReleaseTime] = useState(initialData?.releaseTime || "06:00");
  const [borderTime, setBorderTime] = useState(initialData?.borderTime || "13:00");
  const [endTime, setEndTime] = useState(initialData?.endTime || "18:00");
  const [birdsPerLoft, setBirdsPerLoft] = useState(initialData?.birdsPerLoft || 9);
  const [prize1, setPrize1] = useState(initialData?.prizePool?.first || "");
  const [prize2, setPrize2] = useState(initialData?.prizePool?.second || "");
  const [prize3, setPrize3] = useState(initialData?.prizePool?.third || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!tName.trim() || !orgName.trim() || !orgPhone.trim()) return alert("Fill Tournament Name, Organiser Name, and Phone Number.");
    if (regEndDate > tDate) return alert("Registration End Date cannot be after Match Date.");
    onSubmit({
      name: tName.trim(),
      organizerName: orgName.trim(),
      organizerPhone: orgPhone.trim(),
      date: tDate,
      registrationEndDate: regEndDate,
      regEndMs: new Date(`${regEndDate}T23:59:59`).getTime(),
      releaseTime,
      borderTime,
      endTime,
      birdsPerLoft: Math.max(1, Number(birdsPerLoft) || 9),
      prizePool: { first: prize1.trim() || "Trophy", second: prize2.trim() || "Trophy", third: prize3.trim() || "Trophy" }
    });
  };

  return (
    <div style={{ marginTop: 12, padding: 12, background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <h3 style={{ margin: 0, fontSize: 15, color: "#064e3b" }}>{isEdit ? "Edit Tournament Details" : "Organise New Flying Tournament"}</h3>
        {onCancel && <button type="button" onClick={onCancel} style={{ ...s.logoutBtn, padding: "4px 8px", fontSize: 11 }}>Cancel</button>}
      </div>
      <div style={{ fontSize: 11, color: "#b45309", fontWeight: 700, marginBottom: 10 }}>
        Editable &amp; deletable only until Registration End Date. After that, only Munsif assignment is allowed.
      </div>
      <form onSubmit={handleSubmit} style={s.col}>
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
        <button type="submit" style={s.greenBtn}>{isEdit ? "Save Tournament Changes" : "Launch Tournament"}</button>
      </form>
    </div>
  );
}
