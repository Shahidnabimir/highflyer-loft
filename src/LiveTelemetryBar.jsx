import React from 'react';
import { formatHrsMins, formatTime12h } from './tournamentUtils.js';

export default function LiveTelemetryBar({ show, sorted, loftWeather, birdsReleased, birdsInAir, recentArrivals }) {
  if (!show) return null;

  const birdsLanded = Math.max(0, birdsReleased - birdsInAir);

  return (
    <>
      {/* Released vs Came Down vs In Air */}
      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '10px 14px', marginBottom: '10px', display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '10px', fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase' }}>🦅 Released</div>
          <div style={{ fontSize: '16px', fontWeight: 900, color: '#1e3a8a' }}>{birdsReleased}</div>
        </div>
        <div style={{ width: '1px', height: '26px', background: '#bfdbfe' }} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '10px', fontWeight: 800, color: '#b45309', textTransform: 'uppercase' }}>⬇️ Came Down</div>
          <div style={{ fontSize: '16px', fontWeight: 900, color: '#92400e' }}>{birdsLanded}</div>
        </div>
        <div style={{ width: '1px', height: '26px', background: '#bfdbfe' }} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '10px', fontWeight: 800, color: '#047857', textTransform: 'uppercase' }}>🕊️ Still in Air</div>
          <div style={{ fontSize: '16px', fontWeight: 900, color: '#065f46' }}>{birdsInAir}</div>
        </div>
      </div>

      {/* Exact GPS Weather for Every Participating Loft */}
      <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '8px 12px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', whiteSpace: 'nowrap', fontSize: '11.5px' }}>
        <span style={{ background: '#047857', color: '#fff', fontSize: '10px', fontWeight: 900, padding: '3px 8px', borderRadius: '6px', flexShrink: 0 }}>
          🌡️ LOFT LIVE SKY
        </span>
        {sorted.map((loft) => {
          const w = loftWeather?.[loft.id];
          return (
            <span key={loft.id} style={{ background: '#ffffff', border: '1px solid #a7f3d0', padding: '4px 10px', borderRadius: '8px', color: '#064e3b' }}>
              <strong>{loft.loftName}</strong>
              {loft.district ? <span style={{ color: '#059669' }}> ({loft.district})</span> : ''}:{' '}
              {w ? (
                <strong>{w.temp}°C • {w.condition} • 💨 {w.wind} km/h</strong>
              ) : (
                <span style={{ color: '#64748b' }}>Syncing GPS...</span>
              )}
            </span>
          );
        })}
      </div>

      {/* Real-Time Latest Arrivals Feed */}
      <div style={{ background: '#0f172a', color: '#f8fafc', borderRadius: '10px', padding: '9px 12px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', whiteSpace: 'nowrap', fontSize: '11.5px' }}>
        <span style={{ background: '#dc2626', color: '#fff', fontSize: '10px', fontWeight: 900, padding: '3px 8px', borderRadius: '6px', letterSpacing: '0.4px' }}>
          🔔 LATEST ARRIVALS
        </span>
        {recentArrivals.length === 0 ? (
          <span style={{ color: '#94a3b8', fontWeight: 600 }}>All released birds are currently flying in the air...</span>
        ) : (
          recentArrivals.slice(0, 10).map((item) => (
            <span key={item.id} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)', padding: '4px 10px', borderRadius: '8px' }}>
              <strong style={{ color: '#fbbf24' }}>{formatTime12h(item.rawTime)}</strong> — <strong>{item.loftName}</strong> (B{item.birdNo}){' '}
              {item.isFlewAgain ? (
                <span style={{ color: '#fcd34d', fontWeight: 700 }}>🔄 Flew Again</span>
              ) : item.isConfirmed ? (
                <span style={{ color: '#6ee7b7', fontWeight: 700 }}>✅ {formatHrsMins(item.mins)}</span>
              ) : (
                <span style={{ color: '#fca5a5', fontWeight: 800 }}>🔴 On Roof</span>
              )}
            </span>
          ))
        )}
      </div>
    </>
  );
}
