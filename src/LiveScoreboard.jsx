import React from 'react';
import { getAuth } from 'firebase/auth';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, getLoftDate, calcBirdMinutes, formatHrsMins } from './tournamentUtils.js';
import MunsifGate from './MunsifGate.jsx';
import ScoreboardHeader from './ScoreboardHeader.jsx';
import { printFinalScorecard } from './printFinalScorecard.js';

export default function LiveScoreboard({ tournament, user, onBack }) {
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
        <button style={s.darkBtn} onClick={onBack}>← Back to Tournaments</button>
        {isViewer && (isEnded || hasCompletedLoft) && (
          <button style={s.greenBtn} onClick={() => printFinalScorecard(tournament)}>📄 Download Final Scorecard (PDF)</button>
        )}
      </div>
      <MunsifGate tournament={tournament} user={user} />
      <ScoreboardHeader tournament={tournament} />

      <div style={{ ...s.card, overflowX: 'auto', padding: '10px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#1e3a8a', color: '#fff', textAlign: 'left' }}>
              <th style={{ padding: '8px 10px' }}>Loft Owner</th>
              {Array.from({ length: count }, (_, i) => <th key={i} style={{ padding: '8px', borderLeft: '1px solid #3b82f6', textAlign: 'center' }}>Bird {i + 1}</th>)}
              <th style={{ padding: '8px', borderLeft: '1px solid #3b82f6', background: '#0f172a', textAlign: 'center' }}>Line Total</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((loft, rank) => {
              const out = getReleaseStatus(tournament, loft).isCancelled;
              const fDate = getLoftDate(tournament, loft);
              return (
                <tr key={loft.id} style={{ borderBottom: '1px solid #cbd5e1', background: out ? '#fef2f2' : rank === 0 && loft.totalMinutes > 0 ? '#fefce8' : '#fff' }}>
                  <td style={{ padding: '8px 10px', fontWeight: 'bold', textAlign: 'left', color: '#0f172a' }}>
                    {out ? '❌' : `#${rank + 1}`} {loft.loftName} <span style={{ fontWeight: 'normal', color: '#475569' }}>(Form #{loft.serialNo || '01'})</span>
                    <div style={{ fontSize: '11px', fontWeight: 'normal', color: '#64748b', marginTop: 2 }}>District: {loft.district || '-'} | Ustad: {loft.ustad || '-'} | Date: {fDate || 'TBD'}</div>
                  </td>
                  {Array.from({ length: count }, (_, i) => {
                    const time = loft.birds?.[i], pend = loft.pendingRoof?.[i], gps = loft.gpsChecks?.[i];
                    const mins = calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, time);
                    const isRoofBlink = Boolean(pend && !time && !out);
                    return (
                      <td key={i} style={{ padding: '6px', borderLeft: '1px solid #e2e8f0', verticalAlign: 'middle', textAlign: 'center', animation: isRoofBlink ? 'blinkRoof 1s infinite' : 'none' }}>
                        {out ? <span style={{ color: '#dc2626', fontSize: '10px' }}>OUT</span>
                          : time === 'VOID' ? <span style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '10px' }}>🦅 LOST</span>
                          : time ? <div><strong>✅ {time}</strong><div style={{ fontSize: '10px' }}>{mins > 0 ? formatHrsMins(mins) : '⛔ BORDER'}</div>{gps?.lat && <div style={{ fontSize: '9px', color: gps.ok ? '#15803d' : '#b91c1c' }}>📍 {gps.dist}m</div>}</div>
                          : pend ? <div style={{ fontSize: '10px', fontWeight: 'bold' }}>🚨 ROOF: {pend}<br />(Cage Wait)</div>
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
    </div>
  );
}
