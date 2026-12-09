import React from 'react';
import { s } from './styles.js';
import { getTourneyStatus, getChampion, calcBirdMinutes, formatHrsMins } from './tournamentUtils.js';

export default function ScoreboardHeader({ tournament }) {
  const { badge, isEnded } = getTourneyStatus(tournament);
  const champ = isEnded ? getChampion(tournament.lofts) : null;
  const windowStr = tournament.matchEndDate && tournament.matchEndDate !== tournament.matchDate
    ? `${tournament.matchDate} → ${tournament.matchEndDate}` : tournament.matchDate;

  let bestBird = null;
  let latestFirst = null;
  (tournament.lofts || []).forEach((l) => {
    const validBirds = (l.birds || [])
      .map((t, idx) => ({ t, idx, mins: calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t) }))
      .filter((b) => b.mins > 0);
    validBirds.forEach((b) => {
      if (!bestBird || b.mins > bestBird.mins) {
        bestBird = { ...b, loftName: l.loftName, info: l.pigeonList?.[b.idx]?.breed || `Bird #${b.idx + 1}` };
      }
    });
    if (validBirds.length > 0) {
      const firstLand = [...validBirds].sort((a, b) => a.t.localeCompare(b.t))[0];
      if (!latestFirst || firstLand.t > latestFirst.t) {
        latestFirst = { t: firstLand.t, loftName: l.loftName, mins: firstLand.mins };
      }
    }
  });

  return (
    <div style={{ ...s.card, borderLeft: '5px solid #16a34a', color: '#0f172a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#1e3a8a' }}>👤 {tournament.organiser} • 📞 {tournament.phone}</div>
          <h2 style={{ margin: '4px 0 0 0', fontSize: '20px', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase' }}>{tournament.name}</h2>
        </div>
        <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', background: isEnded ? '#1e293b' : '#dc2626', color: '#fff' }}>{badge}</span>
      </div>
      <div style={{ fontSize: '12px', marginTop: '8px', color: '#1e293b' }}>
        <strong>Date:</strong> {windowStr} | <strong>Udaan:</strong> {tournament.releaseTime} | <strong>Border:</strong> {tournament.borderLine} | <strong>Cut-off:</strong> {tournament.endTime}
      </div>
      <div style={{ fontSize: '12px', marginTop: '6px', padding: '6px 8px', background: '#f1f5f9', borderRadius: '6px', color: '#0f172a' }}>
        <strong>💰 Prizes:</strong> 🥇 1st: <strong>{tournament.prize1 || '-'}</strong> | 🥈 2nd: <strong>{tournament.prize2 || '-'}</strong> | 🥉 3rd: <strong>{tournament.prize3 || '-'}</strong>
      </div>
      {(isEnded || bestBird || latestFirst) && (
        <div style={{ marginTop: '8px', padding: '8px', background: '#fef9c3', border: '1.5px solid #eab308', borderRadius: '8px', fontSize: '12px', color: '#713f12' }}>
          {isEnded && champ && <div>🏆 <strong>Tournament Winner:</strong> {champ.loftName} — <strong>{formatHrsMins(champ.totalMinutes)}</strong></div>}
          {bestBird && <div>🦅 <strong>Highest Flying Bird:</strong> {bestBird.info} ({bestBird.loftName}) — <strong>{formatHrsMins(bestBird.mins)}</strong></div>}
          {latestFirst && <div>🐢 <strong>Day 1 Latest 1st Bird:</strong> {latestFirst.loftName} — landed at <strong>{latestFirst.t}</strong> ({formatHrsMins(latestFirst.mins)})</div>}
        </div>
      )}
    </div>
  );
}
