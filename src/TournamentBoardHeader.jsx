import React from 'react';
import { s } from './styles.js';
import { formatTime12h } from './tournamentUtils.js';

export default function TournamentBoardHeader({ tournament, badge, isEnded, totalBirds, countedBirds }) {
  const windowStr = tournament.matchEndDate && tournament.matchEndDate !== tournament.matchDate
    ? `${tournament.matchDate} → ${tournament.matchEndDate}` : tournament.matchDate;
  const fallbackPrize = tournament.bahadurPigeon || tournament.bahadurPigeonPrize;
  const firstPrize = tournament.firstBahadurPrize || fallbackPrize;
  const lastPrize = tournament.lastBahadurPrize || fallbackPrize;

  return (
    <div style={{ ...s.card, borderTop: '5px solid #dc2626', background: 'linear-gradient(180deg, #fff5f5 0%, #ffffff 42%)', color: '#0f172a', marginBottom: '12px', boxShadow: '0 4px 12px rgba(15,23,42,0.06)' }}>
      {/* Centered Tournament Name, Under Rules & Status Badge */}
      <div style={{ textAlign: 'center', borderBottom: '1px solid #fecaca', paddingBottom: '10px' }}>
        <div style={{ marginBottom: '6px' }}>
          <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '12px', fontSize: '10px', fontWeight: 800, background: isEnded ? '#1e293b' : '#16a34a', color: '#fff', letterSpacing: '0.4px' }}>
            {badge}
          </span>
        </div>

        <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 900, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
          <strong>{tournament.name}</strong>
        </h2>

        <div style={{ fontSize: '13px', fontWeight: 800, color: '#065f46', marginTop: '4px' }}>
          📜 Under Rules: <strong>{tournament.underRules || '-'}</strong>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
          <span style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '4px 10px', fontSize: '11.5px', fontWeight: 700 }}>
            🏆 Org 1: {tournament.organiser || '-'}{tournament.phone ? ` (📞 ${tournament.phone})` : ''}
          </span>
          {(tournament.organiser2 || tournament.phone2) && (
            <span style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '4px 10px', fontSize: '11.5px', fontWeight: 700, color: '#1e3a8a' }}>
              🤝 Org 2: {tournament.organiser2 || '-'}{tournament.phone2 ? ` (📞 ${tournament.phone2})` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Centered Schedule, Birds & Prizes */}
      <div style={{ fontSize: '12px', marginTop: '8px', color: '#1e293b', lineHeight: 1.65, textAlign: 'center' }}>
        <div>
          <strong>📅 Window:</strong> {windowStr} | <strong>🕊️ Lofts:</strong> {(tournament.lofts || []).length} |{' '}
          <strong>💰 Total Fee / Loft:</strong> ₹{tournament.feePerLoft || '0'}
        </div>
        <div>
          <strong>🦅 Birds:</strong> {totalBirds} Total ({countedBirds === totalBirds ? `All ${totalBirds} Counted` : `Best ${countedBirds} Counted`}) |{' '}
          <strong>⏰ Udaan:</strong> {formatTime12h(tournament.releaseTime)} | <strong>Border:</strong> {formatTime12h(tournament.borderLine)} | <strong>Cut-off:</strong> {formatTime12h(tournament.endTime)}
        </div>
        <div style={{ marginTop: '6px', padding: '6px 8px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div><strong>💰 Prizes:</strong> 🥇 1st: <strong>{tournament.prize1 || '-'}</strong> | 🥈 2nd: <strong>{tournament.prize2 || '-'}</strong> | 🥉 3rd: <strong>{tournament.prize3 || '-'}</strong></div>
          {(firstPrize || lastPrize) && (
            <div style={{ color: '#b91c1c', marginTop: '2px' }}>
              🥇 <strong>1st Bahadur:</strong> <strong>{firstPrize || '-'}</strong> | 🦅 <strong>Last Bahadur:</strong> <strong>{lastPrize || '-'}</strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
