import React, { useState } from 'react';
import { collection, doc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { s } from './styles.js';
import { calcFlightMins, formatHrsMins } from './flyingHelpers.js';

export default function FlyingReleaseTab({ db, uid, allNames, flyingNow, missing = [], onMarkMissing }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [startTime, setStartTime] = useState('06:00');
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
    if (!lt) return alert('Tap the clock box and select landing time first.');
    const mins = calcFlightMins(log.startTime, lt);
    await updateDoc(doc(db, 'flight_logs', log.id), { landTime: lt, totalMinutes: mins, durationLabel: formatHrsMins(mins), status: 'LANDED' });
  };

  const boxBtn = (bg, color, border) => ({ padding: '5px 8px', borderRadius: 6, border: `1.5px solid ${border}`, background: bg, color, fontWeight: 700, fontSize: 12, cursor: 'pointer', flexShrink: 0 });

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
            <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', marginBottom: 8, marginLeft: 4, borderRadius: 8, background: '#f8fafc', border: '1px solid #cbd5e1', borderLeft: '4px solid #0284c7', gap: 6 }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.pigeonName}</div>
                <div style={{ fontSize: 11, color: '#64748b', paddingLeft: 4 }}>Start: {l.startTime}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #16a34a', borderRadius: 6, background: '#fff', padding: '2px 4px' }}>
                  <span style={{ fontSize: 12 }}>🕒</span>
                  <input type="time" style={{ border: 'none', background: 'transparent', fontSize: 11, width: 72 }} value={landInputs[l.id] || ''} onChange={(e) => setLandInputs({ ...landInputs, [l.id]: e.target.value })} />
                  <button type="button" onClick={() => saveLand(l)} style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 4, padding: '3px 6px', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>Save</button>
                </div>
                <button type="button" title="Taken by Falcon" onClick={() => onMarkMissing(l.id, 'Falcon')} style={boxBtn('#fee2e2', '#b91c1c', '#fca5a5')}>🦅</button>
                <button type="button" title="Pending / Not Back" onClick={() => onMarkMissing(l.id, 'Pending')} style={boxBtn('#fef3c7', '#92400e', '#fcd34d')}>⏳</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
