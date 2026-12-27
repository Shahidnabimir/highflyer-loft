import React from 'react';
import { s } from './styles.js';
import { calcBirdMinutes, formatHrsMins, formatTime12h } from './tournamentUtils.js';

export default function LoftBirdTable({ loft, isTop3, countedBirds, countedSet, releaseTime, borderLine, endTime, canEdit, onGpsLand }) {
  const birdsArr = Array.isArray(loft.birds) ? loft.birds : [];
  return (
    <div style={{ overflowX: 'auto', marginTop: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', color: '#0f172a' }}>
        <thead>
          <tr style={{ background: isTop3 ? '#15803d' : '#1e3a8a', color: '#fff' }}>
            <th style={{ padding: '7px 8px', textAlign: 'center', width: '36px' }}>#</th>
            <th style={{ padding: '7px 8px', textAlign: 'left' }}>Breed / Ring</th>
            <th style={{ padding: '7px 8px', textAlign: 'center' }}>Baithak</th>
            <th style={{ padding: '7px 8px', textAlign: 'center' }}>Flight (Best {countedBirds})</th>
            <th style={{ padding: '7px 8px', textAlign: 'center' }}>GPS</th>
          </tr>
        </thead>
        <tbody>
          {birdsArr.map((time, i) => {
            const p = loft.pigeonList?.[i] || {};
            const mins = calcBirdMinutes(releaseTime, borderLine, endTime, time);
            const isDropped = mins > 0 && !countedSet.has(i);
            const gps = loft.gpsChecks?.[i], st = loft.birdStatuses?.[i];
            return (
              <tr key={i} style={{ borderBottom: '1px solid #e2e8f0', background: isDropped ? '#fffbeb' : (i % 2 === 0 ? '#fff' : '#f8fafc'), opacity: isDropped ? 0.8 : 1 }}>
                <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 700 }}>{i + 1}</td>
                <td style={{ padding: '7px 8px', textAlign: 'left', fontWeight: 600 }}>{p.breed || '-'} / {p.ring || '-'}</td>
                <td style={{ padding: '7px 8px', textAlign: 'center' }}>
                  {st === 'FALCON' ? <span style={{ color: '#dc2626', fontWeight: 700 }}>🦅 FALCON</span>
                    : st === 'WRONG_LANDING' ? <span style={{ color: '#dc2626', fontWeight: 700 }}>🚫 WRONG</span>
                    : st === 'FLEW_AGAIN' ? <span style={{ color: '#d97706', fontWeight: 700 }}>🔄 FLEW AGAIN</span>
                    : time === 'VOID' ? <span style={{ color: '#dc2626', fontWeight: 700 }}>VOID</span>
                    : time ? <strong>{formatTime12h(time)}</strong>
                    : loft.firstRoofTimes?.[i] ? <span style={{ color: '#0369a1', fontWeight: 700 }}>⏳ {formatTime12h(loft.firstRoofTimes[i])}</span> : '-'}
                  {canEdit && <button type="button" style={{ ...s.greenBtn, width: 'auto', padding: '2px 7px', fontSize: '11px', marginLeft: '6px' }} onClick={() => onGpsLand(i)}>📍 Land</button>}
                </td>
                <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 700, color: isDropped ? '#b45309' : mins > 0 ? '#166534' : time ? '#dc2626' : '#64748b' }}>
                  {isDropped ? <span><span style={{ textDecoration: 'line-through' }}>{formatHrsMins(mins)}</span> <span style={{ fontSize: '10px', background: '#fef3c7', padding: '1px 5px', borderRadius: '4px' }}>SKIP</span></span>
                    : mins > 0 ? formatHrsMins(mins) : time ? 'CUT' : '-'}
                </td>
                <td style={{ padding: '7px 8px', textAlign: 'center' }}>{gps ? (gps.ok ? `✅ ${gps.dist}m` : `⚠️ ${gps.dist ?? '?'}m`) : '-'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
