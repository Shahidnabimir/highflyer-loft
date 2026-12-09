import React, { useState } from 'react';
import { collection, doc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { s } from './styles.js';
import { calcFlightMins, formatHrsMins } from './flyingHelpers.js';

export default function FlyingReleaseTab({ db, uid, allNames, flyingNow, missing = [], onMarkMissing }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [startTime, setStartTime] = useState('06:00');
  const [openClockId, setOpenClockId] = useState(null);
  const [landInputs, setLandInputs] = useState({});

  const busySet = new Set([
    ...flyingNow.map((l) => String(l.pigeonName || '').trim().toLowerCase()),
    ...missing.map((m) => String(m.pigeonName || '').trim().toLowerCase())
  ]);
  const groundedBirds = allNames.filter((n) => !busySet.has(n.trim().toLowerCase()));
  const visibleBirds = groundedBirds.filter((n) => n.toLowerCase().includes(search.toLowerCase()));
  const toggleBird = (name) => setSelected((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));

  const release = async (e) => {
    e.preventDefault();
    if (!selected.length || !startTime || !uid) return alert('Pick at least 1 pigeon and start time.');
    try {
      const today = new Date().toISOString().slice(0, 10);
      for (let i = 0; i < selected.length; i += 450) {
        const batch = writeBatch(db);
        selected.slice(i, i + 450).forEach((pigeonName) => batch.set(doc(collection(db, 'flight_logs')), {
          loftId: uid, pigeonName, date: today, startTime, landTime: '', totalMinutes: 0, status: 'FLYING', createdAt: serverTimestamp()
        }));
        await batch.commit();
      }
      setSelected([]); setPickerOpen(false);
    } catch (err) { alert('Could not start flight: ' + err.message); }
  };

  const saveLand = async (log) => {
    const lt = landInputs[log.id];
    if (!lt) return alert('Select landing time first.');
    const mins = calcFlightMins(log.startTime, lt);
    await updateDoc(doc(db, 'flight_logs', log.id), { landTime: lt, totalMinutes: mins, durationLabel: formatHrsMins(mins), status: 'LANDED' });
    setOpenClockId(null);
  };

  const boxBtn = (bg, color, border) => ({ padding: '6px 10px', borderRadius: 6, border: `1.5px solid ${border}`, background: bg, color, fontWeight: 700, fontSize: 13, cursor: 'pointer' });

  return (
    <div>
      <div style={s.card}>
        <h3 style={{ margin: '0 0 8px' }}>1. Release Pigeons ({selected.length} Picked • {groundedBirds.length} Available)</h3>
        <form onSubmit={release} style={s.col}>
          <div style={s.row}>
            <button type="button" style={pickerOpen ? s.logoutBtn : s.darkBtn} onClick={() => setPickerOpen(!pickerOpen)}>
              {pickerOpen ? 'Close Bird List' : `📋 Pick Birds (${selected.length}/${groundedBirds.length})`}
            </button>
            <input type="time" style={s.input} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          {pickerOpen && (
            <div style={{ border: '1px solid #cbd5e1', borderRadius: 8, padding: 8, background: '#f8fafc', maxHeight: 240, overflowY: 'auto' }}>
              <div style={{ ...s.row, marginBottom: 6 }}>
                <input style={s.input} placeholder="Filter available birds..." value={search} onChange={(e) => setSearch(e.target.value)} />
                <button type="button" style={{ ...s.darkBtn, fontSize: 11 }} onClick={() => setSelected(visibleBirds)}>Select All</button>
                <button type="button" style={{ ...s.logoutBtn, fontSize: 11 }} onClick={() => setSelected([])}>Clear</button>
              </div>
              {visibleBirds.map((name) => (
                <label key={name} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', marginBottom: 4, borderRadius: 6, background: '#fff', border: '1px solid #e2e8f0', cursor: 'pointer', fontSize: 13 }}>
                  <input type="checkbox" checked={selected.includes(name)} onChange={() => toggleBird(name)} />
                  <span style={{ fontWeight: selected.includes(name) ? 700 : 400 }}>{name}</span>
                </label>
              ))}
            </div>
          )}
          <button type="submit" style={s.greenBtn}>Start Flight Timer ({selected.length} Picked)</button>
        </form>
      </div>
      {flyingNow.length > 0 && (
        <div style={s.card}>
          <h3 style={{ margin: '0 0 10px', color: '#0369a1' }}>2. Log Landing ({flyingNow.length} In Air)</h3>
          {flyingNow.map((l) => (
            <div key={l.id} style={{ padding: '10px', marginBottom: 8, marginLeft: 4, borderRadius: 8, background: '#f8fafc', border: '1px solid #cbd5e1', borderLeft: '4px solid #0284c7' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{l.pigeonName}</div>
                  <div style={{ fontSize: 12, color: '#475569', paddingLeft: 4, marginTop: 2 }}>📅 {l.date} • Start: <b>{l.startTime}</b></div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button type="button" title="Log Landing Time" onClick={() => setOpenClockId(openClockId === l.id ? null : l.id)} style={boxBtn('#dcfce7', '#15803d', '#86efac')}>🕒</button>
                  <button type="button" title="Taken by Falcon" onClick={() => onMarkMissing(l.id, 'Falcon')} style={boxBtn('#fee2e2', '#b91c1c', '#fca5a5')}>🦅</button>
                  <button type="button" title="Pending / Not Back" onClick={() => onMarkMissing(l.id, 'Pending')} style={boxBtn('#fef3c7', '#92400e', '#fcd34d')}>⏳</button>
                </div>
              </div>
              {openClockId === l.id && (
                <div style={{ ...s.row, marginTop: 8, paddingTop: 8, borderTop: '1px solid #e2e8f0', alignItems: 'center' }}>
                  <input type="time" style={s.input} value={landInputs[l.id] || ''} onChange={(e) => setLandInputs({ ...landInputs, [l.id]: e.target.value })} />
                  <button type="button" style={s.greenBtn} onClick={() => saveLand(l)}>✅ Save Land</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
