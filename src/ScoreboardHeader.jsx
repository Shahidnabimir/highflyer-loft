import React from 'react';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, getBahadurPigeon, formatTime12h, formatHrsMins } from './tournamentUtils.js';

export default function ScoreboardHeader({ tournament }) {
  const { badge, isEnded } = getTourneyStatus(tournament);
  const bahadur = getBahadurPigeon(tournament);
  const windowStr = tournament.matchEndDate && tournament.matchEndDate !== tournament.matchDate
    ? `${tournament.matchDate} → ${tournament.matchEndDate}` : tournament.matchDate;
  const fallbackPrize = tournament.bahadurPigeon || tournament.bahadurPigeonPrize;
  const firstPrize = tournament.firstBahadurPrize || fallbackPrize;
  const lastPrize = tournament.lastBahadurPrize || fallbackPrize;

  const top3 = [...(tournament.lofts || [])]
    .filter((l) => !getReleaseStatus(tournament, l).isCancelled && (l.totalMinutes || 0) > 0)
    .sort((a, b) => (b.totalMinutes || 0) - (a.totalMinutes || 0))
    .slice(0, 3);

  return (
    <div style={{ ...s.card, borderTop: '5px solid #dc2626', textAlign: 'center', color: '#0f172a', marginBottom: '12px' }}>
      <div style={{ background: '#dc2626', color: '#fff', padding: '8px 12px', borderRadius: '8px', marginBottom: '8px' }}>
        <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {tournament.name}
        </h2>
      </div>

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
        <div><strong>💰 Prizes:</strong> 🥇 1st: <strong>{tournament.prize1 || '-'}</strong> | 🥈 2nd: <strong>{tournament.prize2 || '-'}</strong> | 🥉 3rd: <strong>{tournament.prize3 || '-'}</strong></div>
        {(firstPrize || lastPrize) && (
          <div style={{ color: '#b91c1c', fontWeight: 700, marginTop: '3px' }}>
            🥇 1st Bahadur Prize: <strong>{firstPrize || '-'}</strong> | 🦅 Last Bahadur Prize: <strong>{lastPrize || '-'}</strong>
          </div>
        )}
      </div>

      {top3.length > 0 && (
        <div style={{ marginTop: '8px', padding: '8px 10px', background: '#dcfce7', border: '1px solid #4ade80', borderRadius: '8px', fontSize: '12px', color: '#14532d', lineHeight: 1.6, textAlign: 'left' }}>
          {top3[0] && <div>🥇 <strong>Winner:</strong> <strong style={{ color: '#dc2626', fontWeight: 900 }}>{top3[0].loftName}</strong> <strong>({formatHrsMins(top3[0].totalMinutes)})</strong></div>}
          {top3[1] && <div>🥈 <strong>Runner-Up:</strong> <strong style={{ color: '#dc2626', fontWeight: 900 }}>{top3[1].loftName}</strong> <strong>({formatHrsMins(top3[1].totalMinutes)})</strong></div>}
          {top3[2] && <div>🥉 <strong>3rd Position:</strong> <strong style={{ color: '#dc2626', fontWeight: 900 }}>{top3[2].loftName}</strong> <strong>({formatHrsMins(top3[2].totalMinutes)})</strong></div>}
        </div>
      )}

      {bahadur && (
        <div style={{ marginTop: '8px', padding: '8px 10px', background: '#fefce8', border: '1px solid #fde047', borderRadius: '8px', fontSize: '12px', color: '#854d0e', lineHeight: 1.6, textAlign: 'left' }}>
          {bahadur.firstBahadur && (
            <div>🥇 <strong>1st Bahadur:</strong> <strong style={{ color: '#dc2626', fontWeight: 900 }}>{bahadur.firstBahadur.loftName}</strong> — <strong>{bahadur.firstBahadur.birdName}</strong> <strong>({formatHrsMins(bahadur.firstBahadur.mins)})</strong></div>
          )}
          {bahadur.lastBahadur && (
            <div>🦅 <strong>Last Bahadur:</strong> <strong style={{ color: '#dc2626', fontWeight: 900 }}>{bahadur.lastBahadur.loftName}</strong> — <strong>{bahadur.lastBahadur.birdName}</strong> <strong>({formatHrsMins(bahadur.lastBahadur.mins)})</strong></div>
          )}
        </div>
      )}
    </div>
  );
}
