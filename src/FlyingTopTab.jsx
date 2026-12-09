import React, { useState } from 'react';
import { s } from './styles.js';
import { formatHrsMins, buildPigeonStats } from './flyingHelpers.js';

export default function FlyingTopTab({ logs }) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);
  const ranked = buildPigeonStats(logs).filter((p) => String(p.name || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={s.card}>
      <input style={{ ...s.input, marginBottom: 10 }} placeholder="Search top flyers..." value={search} onChange={(e) => setSearch(e.target.value)} />
      <h3 style={{ margin: '0 0 10px' }}>Top Flyers Ranking (Tap Pigeon for History)</h3>
      {ranked.length === 0 ? (
        <div style={{ color: '#64748b', fontSize: 13 }}>No completed flights yet.</div>
      ) : (
        ranked.map((p, idx) => (
          <div key={p.name} onClick={() => setExpanded(expanded === p.name ? null : p.name)} style={{ padding: 10, marginBottom: 8, borderRadius: 8, border: '1px solid #cbd5e1', borderLeft: idx === 0 ? '5px solid #f59e0b' : '5px solid #059669', cursor: 'pointer' }}>
            <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
              <div><strong>#{idx + 1} {p.name}</strong> <span style={{ fontSize: 12, color: '#64748b' }}>({p.flights.length} flights)</span></div>
              <strong style={{ color: '#059669' }}>{formatHrsMins(p.totalMins)}</strong>
            </div>
            {expanded === p.name && (
              <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid #e2e8f0', fontSize: 12 }}>
                {p.flights.map((f) => (
                  <div key={f.id} style={{ ...s.row, justifyContent: 'space-between', padding: '3px 0' }}>
                    <span>Date: <b>{f.date}</b> | {f.startTime} → {f.landTime}</span>
                    <b>{formatHrsMins(f.totalMinutes)}</b>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
