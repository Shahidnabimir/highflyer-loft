import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, getLoftDate, calcBirdMinutes, formatHrsMins, formatTime12h } from './tournamentUtils.js';
import MunsifGate from './MunsifGate.jsx';
import ScoreboardHeader from './ScoreboardHeader.jsx';
import { printFinalScorecard } from './printFinalScorecard.js';

export default function LiveScoreboard({ tournament, user, onBack }) {
  const [selectedLoft, setSelectedLoft] = useState(null);
  const count = Number(tournament.birdsCount) || 7;
  const authUser = user || getAuth().currentUser;
  const uid = authUser?.uid || '';
  const email = (authUser?.email || '').toLowerCase();
  const isOrganiser = Boolean(uid && uid === (tournament.organizerUid || tournament.createdBy));
  const isMunsif = (tournament.lofts || []).some((l) => [email, uid.toLowerCase()].includes((l.munsifId || '').trim().toLowerCase()));
  const isViewer = !isOrganiser && !isMunsif;

  const { isEnded } = getTourneyStatus(tournament);
  const hasCompletedLoft = (tournament.lofts || []).some((l) => l.birdsLocked && (l.totalMinutes || 0) > 0);
  const sorted = [...(tournament.lofts || [])].sort((a, b) => {
    const aOut = getReleaseStatus(tournament, a).isCancelled ? 1 : 0;
    const bOut = getReleaseStatus(tournament, b).isCancelled ? 1 : 0;
    return aOut !== bOut ? aOut - bOut : (b.totalMinutes || 0) - (a.totalMinutes || 0);
  });

  return (
    <div>
      <style>{`@keyframes blinkRoof{0%,100%{background:#fee2e2;color:#b91c1c}50%{background:#dc2626;color:#fff}}`}</style>
      <div style={{ ...s.row, justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
        <button type="button" style={s.darkBtn} onClick={onBack}>← Back to Tournaments</button>
        {isViewer && (isEnded || hasCompletedLoft) && (
          <button type="button" style={s.greenBtn} onClick={() => printFinalScorecard(tournament)}>📄 Download Final Scorecard (PDF)</button>
        )}
      </div>

      <MunsifGate tournament={tournament} user={user} />
      <ScoreboardHeader tournament={tournament} />

      <div style={{ ...s.card, overflowX: 'auto', padding: '10px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#1e3a8a', color: '#fff', textAlign: 'left' }}>
              <th style={{ padding: '8px 10px', minWidth: '125px' }}>Loft Owner</th>
              {Array.from({ length: count }, (_, i) => (
                <th key={i} style={{ padding: '8px', borderLeft: '1px solid #3b82f6', textAlign: 'center' }}>Bird {i + 1}</th>
              ))}
              <th style={{ padding: '8px', borderLeft: '1px solid #3b82f6', background: '#0f172a', textAlign: 'center' }}>Line Total</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((loft, rank) => {
              const out = getReleaseStatus(tournament, loft).isCancelled;
              return (
                <tr key={loft.id} style={{ borderBottom: '1px solid #cbd5e1', background: out ? '#fef2f2' : rank === 0 && loft.totalMinutes > 0 ? '#fefce8' : '#fff' }}>
                  <td
                    onClick={() => setSelectedLoft({ ...loft, rank: rank + 1, out })}
                    style={{ padding: '8px 10px', textAlign: 'left', cursor: 'pointer', lineHeight: 1.25 }}
                    title="Tap to view owner & pigeon details"
                  >
                    <div style={{ fontWeight: 800, fontSize: '13px', color: '#0f172a' }}>
                      {out ? '❌' : `#${rank + 1}`} {loft.loftName}
                    </div>
                    {loft.district && (
                      <div style={{ fontSize: '10px', fontWeight: 500, color: '#64748b', marginTop: '2px' }}>
                        ({loft.district})
                      </div>
                    )}
                  </td>


                                    {Array.from({ length: count }, (_, i) => {
                    const time = loft.birds?.[i], pend = loft.pendingRoof?.[i], gps = loft.gpsChecks?.[i];
                    const mins = calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, time);
                    const isRoofBlink = Boolean(pend && !time && !out);
                    return (
                      <td key={i} style={{ padding: '6px', borderLeft: '1px solid #e2e8f0', verticalAlign: 'middle', textAlign: 'center', animation: isRoofBlink ? 'blinkRoof 1s infinite' : 'none' }}>
                        {out ? <span style={{ color: '#dc2626', fontSize: '10px' }}>OUT</span>
                          : time === 'VOID' ? <span style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '10px' }}>🦅 LOST</span>
                          : time ? <div><strong>✅ {formatTime12h(time)}</strong><div style={{ fontSize: '10px' }}>{mins > 0 ? formatHrsMins(mins) : '⛔ BORDER'}</div>{gps?.lat && <div style={{ fontSize: '9px', color: gps.ok ? '#15803d' : '#b91c1c' }}>📍 {gps.dist}m</div>}</div>
                          : pend ? <div style={{ fontSize: '10px', fontWeight: 'bold' }}>🚨 ROOF: {formatTime12h(pend)}<br />(Cage Wait)</div>
                          : <span style={{ color: '#94a3b8' }}>-</span>}
                      </td>
                    );
                  })}

                  <td style={{ padding: '8px', borderLeft: '1px solid #cbd5e1', fontWeight: 'bold', fontSize: '12px', textAlign: 'center', color: out ? '#dc2626' : '#166534' }}>
                    {out ? '❌ OUT (>7m)' : formatHrsMins(loft.totalMinutes)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedLoft && (
        <div
          onClick={() => setSelectedLoft(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '14px' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '480px', maxHeight: '85vh', overflowY: 'auto', padding: '16px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.25)', borderTop: '5px solid #dc2626' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#dc2626', textTransform: 'uppercase' }}>
                  Form #{selectedLoft.serialNo || '01'} • Rank #{selectedLoft.rank}
                </span>
                <h3 style={{ margin: '2px 0 0 0', fontSize: '18px', fontWeight: 900, color: '#0f172a' }}>
                  {selectedLoft.loftName}
                </h3>
                {selectedLoft.district && (
                  <div style={{ fontSize: '12px', color: '#475569' }}>({selectedLoft.district})</div>
                )}
              </div>
              <button type="button" onClick={() => setSelectedLoft(null)} style={{ ...s.logoutBtn, padding: '5px 10px', fontSize: '12px' }}>
                ✕ Close
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', background: '#f8fafc', padding: '10px', borderRadius: '8px', marginTop: '10px', fontSize: '12px', color: '#1e293b' }}>
              <div><strong>Ustad / Club:</strong><br />{selectedLoft.ustad || '-'}</div>
              <div><strong>Flight Date:</strong><br />{getLoftDate(tournament, selectedLoft) || 'TBD'}</div>
              <div><strong>Munsif:</strong><br />{selectedLoft.munsif || 'Not Assigned'}</div>
              <div><strong>Total Flight:</strong><br /><span style={{ color: '#166534', fontWeight: 800 }}>{formatHrsMins(selectedLoft.totalMinutes)}</span></div>
              {selectedLoft.lat && selectedLoft.lng && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <strong>Loft GPS:</strong> {selectedLoft.lat}, {selectedLoft.lng}
                </div>
              )}
            </div>

            <h4 style={{ margin: '14px 0 6px 0', fontSize: '13px', fontWeight: 800, color: '#1e3a8a', textTransform: 'uppercase' }}>
              🕊️ Participating Pigeons ({count} Birds)
            </h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ background: '#1e3a8a', color: '#fff', textAlign: 'left' }}>
                  <th style={{ padding: '6px 8px' }}>#</th>
                  <th style={{ padding: '6px 8px' }}>Breed / Color</th>
                  <th style={{ padding: '6px 8px' }}>Ring No.</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>Status / Flight</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: count }, (_, i) => {
                  const p = selectedLoft.pigeonList?.[i] || {};
                  const time = selectedLoft.birds?.[i];
                  const mins = calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, time);
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '7px 8px', fontWeight: 700 }}>{i + 1}</td>
                      <td style={{ padding: '7px 8px', fontWeight: 600, color: '#0f172a' }}>{p.breed || 'Not Entered'}</td>
                      <td style={{ padding: '7px 8px', color: '#475569' }}>{p.ring || '-'}</td>
                      <td style={{ padding: '7px 8px', textAlign: 'right', fontWeight: 700, color: time === 'VOID' ? '#dc2626' : mins > 0 ? '#15803d' : '#64748b' }}>
                        {time === 'VOID' ? '🦅 VOID' : time ? `${formatTime12h(time)} (${mins > 0 ? formatHrsMins(mins) : 'CUT'})` : 'Flying / Pending'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
