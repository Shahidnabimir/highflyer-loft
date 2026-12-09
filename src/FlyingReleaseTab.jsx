import React, { useState } from 'react';
import { collection, doc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { s } from './styles.js';
import { calcFlightMins, formatHrsMins } from './flyingHelpers.js';

export default function FlyingReleaseTab({ db, uid, allNames, flyingNow, onMarkMissing }) {
  const [queryText, setQueryText] = useState('');
  const [selected, setSelected] = useState([]);
  const [startTime, setStartTime] = useState('06:00');
  const [landInputs, setLandInputs] = useState({});

  const addNames = (raw) => {
    const items = String(raw || '').split(/[\n,\t]+/).map((x) => x.trim()).filter(Boolean);
    if (items.length) setSelected(Array.from(new Set([...selected, ...items])));
    setQueryText('');
  };

  const release = async (e) => {
    e.preventDefault();
    const finalList = Array.from(new Set([...selected, ...queryText.split(/[\n,\t]+/).map((x) => x.trim()).filter(Boolean)]));
    if (!finalList.length || !startTime || !uid) return alert('Pick at least 1 pigeon and start time.');
    const today = new Date().toISOString().slice(0, 10);
    for (let i = 0; i < finalList.length; i += 450) {
      const batch = writeBatch(db);
      finalList.slice(i, i + 450).forEach((pigeonName) => batch.set(doc(collection(db, 'flight_logs')), {
        loftId: uid, pigeonName, date: today, startTime, landTime: '', totalMinutes: 0, status: 'FLYING', createdAt: serverTimestamp()
      }));
      await batch.commit();
    }
    setSelected([]); setQueryText('');
  };

  const saveLand = async (log) => {
    const lt = landInputs[log.id];
    if (!lt) return alert('Select landing time first.');
    const mins = calcFlightMins(log.startTime, lt);
    await updateDoc(doc(db, 'flight_logs', log.id), { landTime: lt, totalMinutes: mins, durationLabel: formatHrsMins(mins), status: 'LANDED' });
  };

  const suggestions = queryText.trim()
    ? allNames.filter((n) => n.toLowerCase().includes(queryText.toLowerCase()) && !selected.includes(n)).slice(0, 8)
    : [];

  return (
    <div>
      <div style={s.card}>
        <h3 style={{ margin: '0 0 8px' }}>1. Release Pigeons</h3>
        <form onSubmit={release} style={s.col}>
          <div style={s.row}>
            <input style={s.input} placeholder="Search or type pigeon names..." value={queryText} onChange={(e) => setQueryText(e.target.value)} />
            <button type="button" style={s.darkBtn} onClick={() => addNames(queryText)}>+ Pick</button>
            <input type="time" style={s.input} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          {suggestions.length > 0 && <div style={{ ...s.row, flexWrap: 'wrap', gap: 4 }}>{suggestions.map((n) => <button key={n} type="button" style={{ padding: '4px 8px', borderRadius: 12, border: '1px solid #0284c7', background: '#e0f2fe', cursor: 'pointer', fontSize: 12 }} onClick={() => addNames(n)}>+ {n}</button>)}</div>}
          {selected.length > 0 && <div style={{ ...s.row, flexWrap: 'wrap', gap: 4 }}>{selected.map((n) => <span key={n} style={{ padding: '3px 8px', borderRadius: 12, background: '#dcfce7', color: '#166534', fontSize: 12 }}>{n} <b style={{ cursor: 'pointer' }} onClick={() => setSelected(selected.filter((x) => x !== n))}>×</b></span>)}</div>}
          <button type="submit" style={s.greenBtn}>Start Flight ({selected.length} Selected)</button>
        </form>
      </div>

      {flyingNow.length > 0 && (
        <div style={s.card}>
          <h3 style={{ margin: '0 0 8px', color: '#0369a1' }}>2. Log Landing ({flyingNow.length} In Air)</h3>
          {flyingNow.map((l) => (
            <div key={l.id} style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderTop: '1px solid #e2e8f0' }}>
              <span><strong>{l.pigeonName}</strong> ({l.date} • {l.startTime})</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <input type="time" style={{ padding: 4 }} value={landInputs[l.id] || ''} onChange={(e) => setLandInputs({ ...landInputs, [l.id]: e.target.value })} />
                <button style={s.darkBtn} onClick={() => saveLand(l)}>Save</button>
                <button style={s.logoutBtn} onClick={() => onMarkMissing(l.id)}>Missing</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
