import React from 'react';
import { formatHrsMins, formatTime12h } from './tournamentUtils.js';

export default function CardLiveStrip({ isLiveNow, released, cameDown, inAir, arrivals }) {
  if (!isLiveNow) return null;

  return (
    <div style={{ marginTop: '9px', padding: '8px 10px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.72)', border: '1px solid rgba(239, 68, 68, 0.5)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', fontSize: '11.5px', fontWeight: 800, paddingBottom: '6px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <span style={{ color: '#93c5fd' }}>🦅 Released: <strong style={{ color: '#fff' }}>{released}</strong></span>
        <span style={{ color: '#fcd34d' }}>⬇️ Came Down: <strong style={{ color: '#fff' }}>{cameDown}</strong></span>
        <span style={{ color: '#6ee7b7' }}>🕊️ In Air: <strong style={{ color: '#fff' }}>{inAir}</strong></span>
      </div>

      <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', whiteSpace: 'nowrap', fontSize: '11px' }}>
        <span style={{ background: '#dc2626', color: '#fff', fontSize: '9.5px', fontWeight: 900, padding: '2px 7px', borderRadius: '5px', flexShrink: 0 }}>
          🔔 LATEST
        </span>
        {arrivals.length === 0 ? (
          <span style={{ color: '#cbd5e1' }}>All {released} birds currently flying high...</span>
        ) : (
          arrivals.slice(0, 6).map((a) => (
            <span key={a.id} style={{ background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: '6px', color: '#f8fafc' }}>
              <strong style={{ color: '#fbbf24' }}>{formatTime12h(a.rawTime)}</strong> {a.loftName} (B{a.birdNo}){' '}
              {a.flewAgain ? (
                <span style={{ color: '#fcd34d' }}>🔄 Flew</span>
              ) : a.confirmed ? (
                <span style={{ color: '#6ee7b7' }}>✅ {formatHrsMins(a.mins)}</span>
              ) : (
                <span style={{ color: '#fca5a5', fontWeight: 800 }}>🔴 Roof</span>
              )}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
