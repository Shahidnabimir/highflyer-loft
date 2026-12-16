import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, getLoftDate, getLoftTimes, calcBirdMinutes, formatHrsMins, formatTime12h } from './tournamentUtils.js';
import MunsifGate from './MunsifGate.jsx';
import ScoreboardHeader from './ScoreboardHeader.jsx';
import { printFinalScorecard } from './printFinalScorecard.js';

export default function LiveScoreboard({ tournament, user, munsifOnly = false, onBack }) {
  const [selectedLoft, setSelectedLoft] = useState(null);
  const count = Number(tournament.birdsCount) || 7;
  const authUser = user || getAuth().currentUser;
  const uid = authUser?.uid || '';
  const email = (authUser?.email || '').toLowerCase();
  const isOrganiser = Boolean(uid && uid === (tournament.organizerUid || tournament.createdBy));
  const isMunsif = (tournament.lofts || []).some((l) => [email, uid.toLowerCase()].includes((l.munsifId || '').trim().toLowerCase()));
  const isViewer = !isOrganiser && !isMunsif;

  if (munsifOnly) {
    return (
      <div>
        <div style={{ marginBottom: '8px' }}>
          <button type="button" style={s.darkBtn} onClick={onBack}>← Back to Munsif Portal</button>
        </div>
        <MunsifGate tournament={tournament} user={user} />
      </div>
    );
  }

  const { isEnded } = getTourneyStatus(tournament);
  const hasCompletedLoft = (tournament.lofts || []).some((l) => l.birdsLocked && (l.totalMinutes || 0) > 0);
  const sorted = [...(tournament.lofts || [])].sort((a, b) => {
    const aOut = getReleaseStatus(tournament, a).isCancelled ? 1 : 0;
    const bOut = getReleaseStatus(tournament, b).isCancelled ? 1 : 0;
    return aOut !== bOut ? aOut - bOut : (b.totalMinutes || 0) - (a.totalMinutes || 0);
  });

  return (
    <div>
      <div style={{ ...s.row, justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
        <button type="button" style={s.darkBtn} onClick={onBack}>← Back to Tournaments</button>
        {isViewer && (isEnded || hasCompletedLoft) && (
          <button type="button" style={s.greenBtn} onClick={() => printFinalScorecard(tournament)}>📄 Download Final Scorecard (PDF)</button>
        )}
      </div>

      <ScoreboardHeader tournament={tournament} />

      <div style={{ background: '#fff', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', overflowX: 'auto', padding: '6px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#1e3a8a', color: '#fff' }}>
              <th style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>Loft Owner</th>
              {Array.from({ length: count }, (_, i) => (
                <th key={i} style={{ padding: '6px', borderLeft: '1px solid #3b82f6', textAlign: 'center', whiteSpace: 'nowrap' }}>B{i + 1}</th>
              ))}
              <th style={{ padding: '6px 8px', borderLeft: '1px solid #3b82f6', background: '#0f172a', textAlign: 'center', whiteSpace: 'nowrap' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((loft, rank) => {
              const out = getReleaseStatus(tournament, loft).isCancelled;
              const isTop3 = !out && rank < 3 && (loft.totalMinutes || 0) > 0;
              const { releaseTime, borderLine } = getLoftTimes(tournament, loft);
              const badge = out ? '❌' : rank === 0 && isTop3 ? '🥇1' : rank === 1 && isTop3 ? '🥈2' : rank === 2 && isTop3 ? '🥉3' : `#${rank + 1}`;
              return (
                <tr key={loft.id} style={{ borderBottom: '1px solid #cbd5e1', background: out ? '#fef2f2' : isTop3 ? '#dcfce7' : '#fff', color: '#0f172a' }}>
                  <td onClick={() => setSelectedLoft({ ...loft, rank: rank + 1, out })} style={{ padding: '6px 8px', cursor: 'pointer', whiteSpace: 'nowrap', lineHeight: 1.2 }}>
                    <strong style={{ fontSize: '12px', color: isTop3 ? '#14532d' : '#0f172a' }}>{badge} {loft.loftName}</strong>
                    {loft.district && <span style={{ fontSize: '10px', color: '#64748b', marginLeft: '4px' }}>({loft.district})</span>}
                  </td>


                                    {Array.from({ length: count }, (_, i) => {
                    const time = loft.birds?.[i], firstTime = loft.firstRoofTimes?.[i], st = loft.birdStatuses?.[i];
                    const mins = calcBirdMinutes(releaseTime, borderLine, tournament.endTime, time);
                    return (
                      <td key={i} style={{ padding: '5px 6px', borderLeft: '1px solid #e2e8f0', textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.15 }}>
                        {out ? <span style={{ color: '#dc2626', fontSize: '10px' }}>OUT</span>
                          : st === 'FALCON' ? <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '10px' }}>🦅 FALCON</span>
                          : st === 'WRONG_LANDING' ? <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '10px' }}>🚫 WRONG</span>
                          : st === 'FLEW_AGAIN' ? <span style={{ color: '#d97706', fontWeight: 700, fontSize: '10px' }}>🔄 FLEW</span>
                          : time === 'VOID' ? <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '10px' }}>VOID</span>
                          : time ? <><strong style={{ fontSize: '11px' }}>{formatTime12h(time)}</strong> <span style={{ fontSize: '9.5px', color: '#15803d', fontWeight: 700 }}>({mins > 0 ? formatHrsMins(mins) : 'CUT'})</span></>
                          : firstTime ? <span style={{ fontSize: '10px', fontWeight: 700, color: '#0369a1' }}>⏳ {formatTime12h(firstTime)}</span>
                          : <span style={{ color: '#94a3b8' }}>-</span>}
                      </td>
                    );
                  })}
                  <td style={{ padding: '6px 8px', borderLeft: '1px solid #cbd5e1', fontWeight: 900, fontSize: '11.5px', textAlign: 'center', whiteSpace: 'nowrap', color: out ? '#dc2626' : '#166534' }}>
                    {out ? '❌ OUT' : formatHrsMins(loft.totalMinutes)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedLoft && (() => {
        const { releaseTime: selRel, borderLine: selBorder } = getLoftTimes(tournament, selectedLoft);
        return (
          <div onClick={() => setSelectedLoft(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '14px' }}>
            <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '480px', maxHeight: '85vh', overflowY: 'auto', padding: '16px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.25)', borderTop: '5px solid #dc2626', color: '#0f172a' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
                <div>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: '#dc2626', textTransform: 'uppercase' }}>Form #{selectedLoft.serialNo || '01'} • Rank #{selectedLoft.rank}</span>
                  <h3 style={{ margin: '2px 0 0 0', fontSize: '18px', fontWeight: 900, color: '#0f172a' }}>{selectedLoft.loftName}</h3>
                  {selectedLoft.district && <div style={{ fontSize: '12px', color: '#475569' }}>({selectedLoft.district})</div>}
                </div>
                <button type="button" onClick={() => setSelectedLoft(null)} style={{ ...s.logoutBtn, padding: '5px 10px', fontSize: '12px' }}>✕ Close</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', background: '#f8fafc', padding: '10px', borderRadius: '8px', marginTop: '10px', fontSize: '12px', color: '#1e293b' }}>
                <div><strong>Ustad / Club:</strong><br />{selectedLoft.ustad || '-'}</div>
                <div><strong>Flight Date:</strong><br />{getLoftDate(tournament, selectedLoft) || 'TBD'}</div>
                <div><strong>Munsif:</strong><br />{selectedLoft.munsif || 'Not Assigned'}</div>
                <div><strong>Total Flight:</strong><br /><span style={{ color: '#166534', fontWeight: 800 }}>{formatHrsMins(selectedLoft.totalMinutes)}</span></div>
              </div>
              <div style={{ marginTop: '12px', border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden' }}>
                <div style={{ background: '#1e3a8a', color: '#fff', padding: '6px 10px', fontSize: '12px', fontWeight: 800 }}>🕊️ Pigeon List &amp; Baithak Log (Udaan: {formatTime12h(selRel)})</div>
                <div style={{ padding: '6px 8px', background: '#f1f5f9', fontSize: '11px', fontWeight: 800, display: 'grid', gridTemplateColumns: '28px 1.2fr 1fr 68px', borderBottom: '1px solid #e2e8f0' }}>
                  <span>#</span><span>Pigeon / Ring</span><span>Baithak</span><span style={{ textAlign: 'right' }}>Flight</span>
                </div>
                {Array.from({ length: count }, (_, idx) => {
                  const p = selectedLoft.pigeonList?.[idx] || {}, t = selectedLoft.birds?.[idx], fTime = selectedLoft.firstRoofTimes?.[idx], st = selectedLoft.birdStatuses?.[idx];
                  const m = calcBirdMinutes(selRel, selBorder, tournament.endTime, t);
                  const baithak = st === 'FALCON' ? '🦅 FALCON' : st === 'WRONG_LANDING' ? '🚫 WRONG' : st === 'FLEW_AGAIN' ? '🔄 FLEW AGAIN' : t === 'VOID' ? 'VOID' : t ? `✅ ${formatTime12h(t)}` : fTime ? `⏳ ${formatTime12h(fTime)}` : '-';
                  return (
                    <div key={idx} style={{ padding: '6px 8px', fontSize: '11.5px', display: 'grid', gridTemplateColumns: '28px 1.2fr 1fr 68px', borderTop: '1px solid #e2e8f0', alignItems: 'center' }}>
                      <strong>{idx + 1}</strong>
                      <span><strong>{p.breed || '-'}</strong> <span style={{ color: '#64748b' }}>({p.ring || '-'})</span></span>
                      <strong>{baithak}</strong>
                      <strong style={{ textAlign: 'right', color: m > 0 ? '#166534' : '#64748b' }}>{m > 0 ? formatHrsMins(m) : '-'}</strong>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
