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
    <div style={{ ...s.card, borderTop: '5px solid #dc2626', borderLeft: '1px solid #e2e8f0', background: 'linear-gradient(180deg, #fff5f5 0%, #ffffff 38%)', color: '#0f172a' }}>
      <div style={{ borderBottom: '1px solid #fecaca', paddingBottom: '10px', textAlign: 'center' }}>
        <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 900, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.8px', lineHeight: 1.25 }}>
          {tournament.name}
        </h2>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
          <span style={{ fontWeight: 700, fontSize: '12px', color: '#1e3a8a' }}>
            👤 {tournament.organiser} • 📞 {tournament.phone}
          </span>
          <span style={{ padding: '3px 10px', borderRadius: '12px', fontSize: '10px', fontWeight: 800, letterSpacing: '0.4px', background: isEnded ? '#1e293b' : '#16a34a', color: '#fff' }}>
            {badge}
          </span>
        </div>
      </div>

      <div style={{ fontSize: '12px', marginTop: '8px', color: '#1e293b', textAlign: 'center' }}>
        <strong>Date:</strong> {windowStr} | <strong>Udaan:</strong> {tournament.releaseTime} | <strong>Border:</strong> {tournament.borderLine} | <strong>Cut-off:</strong> {tournament.endTime}
      </div>

      <div style={{ fontSize: '12px', marginTop: '8px', padding: '7px 10px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#0f172a', textAlign: 'center' }}>
        <strong>💰 Prizes:</strong> 🥇 1st: <strong>{tournament.prize1 || '-'}</strong> | 🥈 2nd: <strong>{tournament.prize2 || '-'}</strong> | 🥉 3rd: <strong>{tournament.prize3 || '-'}</strong>
      </div>

      {(isEnded || bestBird || latestFirst) && (
        <div style={{ marginTop: '8px', padding: '8px 10px', background: '#fef9c3', border: '1.5px solid #eab308', borderRadius: '8px', fontSize: '12px', color: '#713f12' }}>
          {isEnded && champ && <div>🏆 <strong>Tournament Winner:</strong> {champ.loftName} — <strong>{formatHrsMins(champ.totalMinutes)}</strong></div>}
          {bestBird && <div>🦅 <strong>Highest Flying Bird:</strong> {bestBird.info} ({bestBird.loftName}) — <strong>{formatHrsMins(bestBird.mins)}</strong></div>}
          {latestFirst && <div>🐢 <strong>Day 1 Latest 1st Bird:</strong> {latestFirst.loftName} — landed at <strong>{latestFirst.t}</strong> ({formatHrsMins(latestFirst.mins)})</div>}
        </div>
      )}
    </div>
  );
}
