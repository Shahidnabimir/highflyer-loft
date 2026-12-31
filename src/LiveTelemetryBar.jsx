import React from 'react';
import { formatHrsMins, formatTime12h } from './tournamentUtils.js';

export default function LiveTelemetryBar({ show, sky, birdsReleased, birdsInAir, recentArrivals }) {
  if (!show) return null;

  const birdsLanded = Math.max(0, birdsReleased - birdsInAir);

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '8px', marginBottom: '10px' }}>
        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '10px', fontWeight: 800, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              🌡️ Tral / Kashmir Live Sky
            </div>
            <div style={{ fontSize: '14.5px', fontWeight: 900, color: '#064e3b', marginTop: '2px' }}>
              {sky ? `${Math.round(sky.temperature_2m)}°C • Wind ${Math.round(sky.wind_speed_10m)} km/h` : 'Loading live sky...'}
            </div>
          </div>
          {sky && (
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#059669', background: '#d1fae5', padding: '3px 8px', borderRadius: '999px' }}>
              💧 {sky.relative_humidity_2m}%
            </span>
          )}
        </div>

        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '10px 12px', display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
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
            <div style={{ fontSize: '10px', fontWeight: 800, color: '#047857', textTransform: 'uppercase' }}>🕊️ In Air</div>
            <div style={{ fontSize: '16px', fontWeight: 900, color: '#065f46' }}>{birdsInAir}</div>
          </div>
        </div>
      </div>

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
