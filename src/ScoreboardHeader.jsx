import React from 'react';
import { s } from './styles.js';
import { getTourneyStatus, getChampion, getBahadurPigeon, formatTime12h, formatHrsMins } from './tournamentUtils.js';

export default function ScoreboardHeader({ tournament }) {
  const { badge, isEnded } = getTourneyStatus(tournament);
  const champ = isEnded ? getChampion(tournament.lofts) : null;
  const bahadur = getBahadurPigeon(tournament);
  const windowStr = tournament.matchEndDate && tournament.matchEndDate !== tournament.matchDate
    ? `${tournament.matchDate} → ${tournament.matchEndDate}` : tournament.matchDate;
  const bahadurPrize = tournament.bahadurPigeon || tournament.bahadurPigeonPrize;

  return (
    <div style={{ ...s.card, borderTop: '5px solid #dc2626', textAlign: 'center', color: '#0f172a', marginBottom: '12px' }}>
      <h2 style={{ margin: '0 0 6px 0', fontSize: '20px', fontWeight: 900, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        {tournament.name}
      </h2>

      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '12px', color: '#1e293b', marginBottom: '8px' }}>
        <span>👤 <strong>{tournament.organiser}</strong> ({tournament.phone})</span>
        {tournament.organiser2 && <span>• 👤 <strong>{tournament.organiser2}</strong> ({tournament.phone2 || '-'})</span>}
        <span style={{ padding: '3px 9px', borderRadius: '10px', fontSize: '10px', fontWeight: 800, background: isEnded ? '#1e293b' : '#16a34a', color: '#fff' }}>
          {badge}
        </span>
      </div>

      <div style={{ fontSize: '12px', color: '#334155', lineHeight: 1.6 }}>
        <div><strong>Date:</strong> {windowStr} | <strong>Entry Fee / Loft:</strong> {tournament.feePerLoft || '-'}</div>
        <div><strong>Udaan:</strong> {formatTime12h(tournament.releaseTime)} | <strong>Border:</strong> {formatTime12h(tournament.borderLine)} | <strong>Cut-off:</strong> {formatTime12h(tournament.endTime)}</div>
      </div>

      <div style={{ marginTop: '8px', padding: '7px 10px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px', color: '#0f172a' }}>
        <strong>💰 Prizes:</strong> 🥇 1st: <strong>{tournament.prize1 || '-'}</strong> | 🥈 2nd: <strong>{tournament.prize2 || '-'}</strong> | 🥉 3rd: <strong>{tournament.prize3 || '-'}</strong>
        {bahadurPrize && <div style={{ color: '#b91c1c', fontWeight: 700, marginTop: '2px' }}>🦅 Bahadur Pigeon Prize: <strong>{bahadurPrize}</strong></div>}
      </div>

      {champ && (
        <div style={{ marginTop: '8px', padding: '8px 10px', background: '#dcfce7', border: '1px solid #4ade80', borderRadius: '8px', fontSize: '13px', fontWeight: 900, color: '#14532d' }}>
          🏆 CHAMPION: {champ.loftName} ({champ.district || '-'}) — {formatHrsMins(champ.totalMinutes)}
        </div>
      )}

      {bahadur && (
        <div style={{ marginTop: '8px', padding: '8px 10px', background: '#fefce8', border: '1px solid #fde047', borderRadius: '8px', fontSize: '12px', color: '#854d0e', lineHeight: 1.6, textAlign: 'left' }}>
          {bahadur.firstBahadur && (
            <div>🥇 <strong>1st Bahadur Pigeon (Latest 1st Bird):</strong> <strong>{bahadur.firstBahadur.birdName}</strong> (Ring: {bahadur.firstBahadur.ring || '-'}) — {bahadur.firstBahadur.loftName} — <strong>{formatHrsMins(bahadur.firstBahadur.mins)}</strong>{bahadurPrize ? ` • Prize: ${bahadurPrize}` : ''}</div>
          )}
          {bahadur.lastBahadur && (
            <div>🦅 <strong>Last Bahadur Pigeon (Longest Flight):</strong> <strong>{bahadur.lastBahadur.birdName}</strong> (Ring: {bahadur.lastBahadur.ring || '-'}) — {bahadur.lastBahadur.loftName} — <strong>{formatHrsMins(bahadur.lastBahadur.mins)}</strong>{bahadurPrize ? ` • Prize: ${bahadurPrize}` : ''}</div>
          )}
        </div>
      )}
    </div>
  );
}
