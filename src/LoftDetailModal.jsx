import React from 'react';
import { s } from './styles.js';
import { getLoftDate, getLoftTimes, calcBirdMinutes, calcBestBirdsTotal, formatHrsMins, formatTime12h } from './tournamentUtils.js';
import { printLoftScorecard } from './printLoftScorecard.js';

export default function LoftDetailModal({ loft, tournament, totalBirds, countedBirds, onClose }) {
  if (!loft) return null;
  const { releaseTime: selRel, borderLine: selBorder } = getLoftTimes(tournament, loft);
  const { totalMinutes, countedSet } = calcBestBirdsTotal(loft.birds || [], selRel, selBorder, tournament.endTime, countedBirds);
  const munsifDisplay = loft.munsif ? `${loft.munsif}${loft.munsif2 ? ` & ${loft.munsif2}` : ''}` : 'Not Assigned';
  const dsIdx = loft.doubleStampIdx !== null && loft.doubleStampIdx !== undefined && loft.doubleStampIdx !== '' ? Number(loft.doubleStampIdx) : null;

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '14px' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '480px', maxHeight: '85vh', overflowY: 'auto', padding: '16px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.25)', borderTop: '5px solid #dc2626', color: '#0f172a' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', gap: '8px' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#dc2626', textTransform: 'uppercase' }}>Form #{loft.serialNo || '01'} • Rank #{loft.rank}</span>
            <h3 style={{ margin: '2px 0 0 0', fontSize: '18px', fontWeight: 900, color: '#0f172a' }}>{loft.loftName}</h3>
            {loft.district && <div style={{ fontSize: '12px', color: '#475569' }}>({loft.district})</div>}
          </div>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => printLoftScorecard(tournament, loft, totalBirds, countedBirds)}
              style={{ ...s.greenBtn, width: 'auto', padding: '5px 10px', fontSize: '11.5px' }}
            >
              🖨️ Print Loft PDF
            </button>
            <button type="button" onClick={onClose} style={{ ...s.logoutBtn, padding: '5px 10px', fontSize: '12px' }}>
              ✕ Close
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', background: '#f8fafc', padding: '10px', borderRadius: '8px', marginTop: '10px', fontSize: '12px', color: '#1e293b' }}>
          <div><strong>Ustad / Club:</strong><br />{loft.ustad || '-'}</div>
          <div><strong>Flight Date:</strong><br />{getLoftDate(tournament, loft) || 'TBD'}</div>
          <div><strong>Munsif:</strong><br />{munsifDisplay}</div>
          <div><strong>Best {countedBirds} Flight:</strong><br /><span style={{ color: '#166534', fontWeight: 800 }}>{formatHrsMins(totalMinutes)}</span></div>
          {dsIdx !== null && (
            <div style={{ gridColumn: '1 / -1', background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: '6px', padding: '5px 8px', color: '#92400e', fontWeight: 800 }}>
              🏅 Double Stamp Bird: #{dsIdx + 1} {loft.pigeonList?.[dsIdx]?.breed || ''} ({loft.pigeonList?.[dsIdx]?.ring || '-'})
            </div>
          )}
        </div>

        <div style={{ marginTop: '12px', border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden' }}>
          <div style={{ background: '#1e3a8a', color: '#fff', padding: '6px 10px', fontSize: '12px', fontWeight: 800 }}>
            🕊️ Pigeon Log • Best {countedBirds} of {totalBirds} (Udaan: {formatTime12h(selRel)})
          </div>
          <div style={{ padding: '6px 8px', background: '#f1f5f9', fontSize: '11px', fontWeight: 800, display: 'grid', gridTemplateColumns: '28px 1.2fr 1fr 78px', borderBottom: '1px solid #e2e8f0' }}>
            <span>#</span><span>Pigeon / Ring</span><span>Baithak</span><span style={{ textAlign: 'right' }}>Flight</span>
          </div>
          {Array.from({ length: totalBirds }, (_, idx) => {
            const p = loft.pigeonList?.[idx] || {}, t = loft.birds?.[idx], fTime = loft.firstRoofTimes?.[idx], st = loft.birdStatuses?.[idx];
            const m = calcBirdMinutes(selRel, selBorder, tournament.endTime, t);
            const isDropped = m > 0 && !countedSet.has(idx);
            const isDS = dsIdx === idx;
            const roofStr = fTime ? ` (${formatTime12h(fTime)})` : '';
            const baithak = st === 'FALCON' ? `🦅 FALCON${roofStr}` : st === 'WRONG_LANDING' ? `🚫 WRONG${roofStr}` : st === 'FLEW_AGAIN' ? `🔄 FLEW${roofStr}` : t === 'VOID' ? `VOID${roofStr}` : t ? `✅ ${formatTime12h(t)}` : fTime ? `⏳ ${formatTime12h(fTime)}` : '-';
            return (
              <div key={idx} style={{ padding: '6px 8px', fontSize: '11.5px', display: 'grid', gridTemplateColumns: '28px 1.2fr 1fr 78px', borderTop: '1px solid #e2e8f0', alignItems: 'center', background: isDS ? '#fde68a' : isDropped ? '#f1f5f9' : '#fff' }}>
                <strong>{idx + 1}</strong>
                <span>
                  <strong>{p.breed || '-'}</strong> <span style={{ color: '#64748b' }}>({p.ring || '-'})</span>
                  {isDS && (
                    <span style={{ marginLeft: '5px', padding: '1px 5px', borderRadius: '4px', background: '#d97706', color: '#fff', fontSize: '9.5px', fontWeight: 800 }}>
                      🏅 DS
                    </span>
                  )}
                </span>
                <strong>{baithak}</strong>
                <strong style={{ textAlign: 'right', color: isDropped ? '#475569' : m > 0 ? '#166534' : '#64748b' }}>
                  {isDropped ? `${formatHrsMins(m)} (SKIP)` : m > 0 ? formatHrsMins(m) : '-'}
                </strong>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
