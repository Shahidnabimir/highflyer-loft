import React from 'react';
import { s } from './styles.js';
import { getTourneyStatus, getChampion } from './tournamentUtils.js';

export default function TournamentCard({ t, user, onSelect, onEdit, onDelete }) {
  const { badge, isRegClosed, isMatchDay, isEnded } = getTourneyStatus(t);
  const champ = isEnded ? getChampion(t.lofts) : null;
  const ownerId = t.organizerUid || t.createdBy;
  const canManage = user?.uid === ownerId && !isRegClosed;

  const badgeStyle = {
    padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold',
    background: isMatchDay && !isEnded ? '#dc2626' : isEnded ? '#1e293b' : '#16a34a',
    color: '#fff', boxShadow: isMatchDay && !isEnded ? '0 0 10px #ef4444' : 'none'
  };

  return (
    <div onClick={() => onSelect(t)} style={{ ...s.card, cursor: 'pointer', borderLeft: '4px solid #16a34a' }}>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0 }}>{t.name}</h3>
        <span style={badgeStyle}>{badge}</span>
      </div>
      <p style={{ margin: '6px 0', fontSize: '14px' }}>
        <strong>Organiser:</strong> {t.organiser} ({t.phone}) | <strong>Match:</strong> {t.matchDate}
      </p>
      <p style={{ margin: '4px 0', fontSize: '13px' }}>
        <strong>Prizes:</strong> 1st: {t.prize1 || '-'} | 2nd: {t.prize2 || '-'} | 3rd: {t.prize3 || '-'}
      </p>
      <p style={{ margin: '4px 0', fontSize: '13px' }}>
        <strong>Participants:</strong> {t.lofts?.length || 0} Lofts | <strong>Reg Ends:</strong> {t.regEndDate}
      </p>
      {canManage && (
        <div style={{ ...s.row, marginTop: '8px' }} onClick={(e) => e.stopPropagation()}>
          <button style={{ ...s.darkBtn, padding: '5px 10px', fontSize: '12px' }} onClick={() => onEdit(t)}>Edit</button>
          <button style={{ ...s.logoutBtn, padding: '5px 10px', fontSize: '12px' }} onClick={() => onDelete(t.id)}>Delete</button>
        </div>
      )}
      {isEnded && champ && (
        <div style={{ marginTop: '8px', padding: '8px', background: '#fef9c3', borderRadius: '6px', color: '#854d0e' }}>
          <strong>1st Position:</strong> {champ.loftName} — <strong>{champ.totalMinutes} mins</strong>
        </div>
      )}
    </div>
  );
}
