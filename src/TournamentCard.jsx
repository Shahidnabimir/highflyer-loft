import React from 'react';
import { s } from './styles.js';
import { getTourneyStatus, getBahadurPigeon, formatHrsMins, formatTime12h } from './tournamentUtils.js';

export default function TournamentCard({ t, onSelect }) {
  const { badge, isEnded } = getTourneyStatus(t);
  const bahadur = getBahadurPigeon(t);
  const windowStr = t.matchEndDate && t.matchEndDate !== t.matchDate
    ? `${t.matchDate} → ${t.matchEndDate}` : t.matchDate;

  const orgs = [
    t.organiser ? `${t.organiser}${t.phone ? ` (${t.phone})` : ''}` : '',
    t.organiser2 ? `${t.organiser2}${t.phone2 ? ` (${t.phone2})` : ''}` : ''
  ].filter(Boolean).join(' • ');

  return (
    <div
      onClick={() => onSelect(t)}
      style={{ ...s.card, cursor: 'pointer', borderLeft: '4px solid #dc2626', marginBottom: '10px' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <strong style={{ fontSize: '16px', fontWeight: 900, color: '#dc2626', textTransform: 'uppercase' }}>
          {t.name}
        </strong>
        <span style={{ padding: '3px 9px', borderRadius: '12px', fontSize: '10px', fontWeight: 800, background: isEnded ? '#1e293b' : '#16a34a', color: '#fff', whiteSpace: 'nowrap' }}>
          {badge}
        </span>
      </div>

      <div style={{ fontSize: '12px', color: '#334155', marginTop: '6px' }}>
        👤 <strong>{orgs}</strong>
      </div>

      <div style={{ fontSize: '12px', color: '#334155', marginTop: '3px' }}>
        📅 {windowStr} | 🕊️ {(t.lofts || []).length} Lofts
        {t.feePerLoft && <span> | 💳 Fee/Loft: <strong style={{ color: '#065f46' }}>{t.feePerLoft}</strong></span>}
      </div>

      <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
        Udaan: <strong>{formatTime12h(t.releaseTime)}</strong> | Border: <strong>{formatTime12h(t.borderLine)}</strong> | Cut-off: <strong>{formatTime12h(t.endTime)}</strong>
      </div>

      {bahadur && (
        <div style={{ marginTop: '8px', padding: '8px 10px', borderRadius: '8px', background: '#fef2f2', border: '1.5px solid #dc2626', fontSize: '12px', color: '#991b1b' }}>
          🦅 <strong>BAHADUR PIGEON:</strong> <strong>{bahadur.birdName}</strong>{bahadur.ring ? ` (${bahadur.ring})` : ''} — <strong>{bahadur.loftName}</strong> — <strong>{formatHrsMins(bahadur.mins)}</strong>
          {t.bahadurPigeon && <span> | 💰 Prize: <strong>{t.bahadurPigeon}</strong></span>}
        </div>
      )}
    </div>
  );
}
