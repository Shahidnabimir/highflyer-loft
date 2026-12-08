import React from 'react';
import { s } from './styles.js';
import { getTourneyStatus, getChampion } from './tournamentUtils.js';

export default function TournamentCard({ t, onSelect }) {
  const { badge, isMatchDay, isEnded } = getTourneyStatus(t);
  const champ = isEnded ? getChampion(t.lofts) : null;
  const windowStr = t.matchEndDate && t.matchEndDate !== t.matchDate ? `${t.matchDate} → ${t.matchEndDate}` : t.matchDate;

  const badgeStyle = {
    padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold',
    background: isMatchDay && !isEnded ? '#dc2626' : isEnded ? '#1e293b' : '#16a34a',
    color: '#fff', boxShadow: isMatchDay && !isEnded ? '0 0 10px #ef4444' : 'none'
  };

  return (
    <div onClick={() => onSelect(t)} style={{
      ...s.card, cursor: 'pointer', marginBottom: '12px', marginLeft: '6px',
      borderLeft: '5px solid #16a34a', borderBottom: '2px solid #cbd5e1', paddingLeft: '14px'
    }}>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
        <h3 style={{ margin: 0, fontSize: '15px' }}>{t.name}</h3>
        <span style={badgeStyle}>{badge}</span>
      </div>
      <div style={{ paddingLeft: '8px', borderLeft: '2px solid #e2e8f0', marginTop: '6px', fontSize: '13px' }}>
        <div><strong>Organiser:</strong> {t.organiser} ({t.phone}) | <strong>Window:</strong> {windowStr}</div>
        <div style={{ marginTop: '3px' }}><strong>Prizes:</strong> 1st: {t.prize1 || '-'} | 2nd: {t.prize2 || '-'} | 3rd: {t.prize3 || '-'}</div>
        <div style={{ marginTop: '3px', color: '#475569' }}><strong>Lofts:</strong> {t.lofts?.length || 0} | <strong>Reg Ends:</strong> {t.regEndDate}</div>
      </div>
      {isEnded && champ && (
        <div style={{ marginTop: '8px', padding: '6px 10px', background: '#fef9c3', borderRadius: '6px', color: '#854d0e', fontSize: '12px' }}>
          🏆 <strong>1st Position:</strong> {champ.loftName} — <strong>{champ.totalMinutes} mins</strong>
        </div>
      )}
    </div>
  );
}

