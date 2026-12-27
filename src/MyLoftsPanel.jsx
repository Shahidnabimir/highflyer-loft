import React, { useState } from 'react';
import { s } from './styles.js';
import LoftFlightCard from './LoftFlightCard.jsx';

export default function MyLoftsPanel({ sorted, tournament, showList, setShowList, isOwner, canEdit, isRegClosed, onLogLanding, onRemove }) {
  const [selectedLoftId, setSelectedLoftId] = useState(null);

  if (!showList) return null;

  const activeLoft = sorted.find((l) => l.id === selectedLoftId) || null;
  const activeRank = activeLoft ? sorted.findIndex((l) => l.id === activeLoft.id) : 0;

  return (
    <div style={{ marginTop: '10px' }}>
      {sorted.length === 0 ? (
        <div style={{ ...s.card, textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
          No lofts registered yet. Tap <strong>+ Add Loft</strong> to register the first loft.
        </div>
      ) : (
        <>
          <div style={{ ...s.card, padding: '10px', background: '#f8fafc', border: '1px solid #cbd5e1', marginBottom: '10px' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#334155', marginBottom: '8px' }}>
              👇 Tap a Loft below to view details, assign Munsif, or print form:
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: '6px' }}>
              {sorted.map((loft, idx) => {
                const isSel = loft.id === selectedLoftId;
                return (
                  <button
                    key={loft.id}
                    type="button"
                    onClick={() => setSelectedLoftId(isSel ? null : loft.id)}
                    style={{
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: isSel ? '2px solid #065f46' : '1px solid #cbd5e1',
                      background: isSel ? '#dcfce7' : '#ffffff',
                      color: '#0f172a',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: '12px', fontWeight: 900, color: isSel ? '#065f46' : '#0f172a' }}>
                      #{loft.serialNo || idx + 1} {loft.loftName}
                    </div>
                    <div style={{ fontSize: '10.5px', color: loft.munsif ? '#15803d' : '#dc2626', fontWeight: 700, marginTop: '2px' }}>
                      {loft.munsif ? `🛡️ ${loft.munsif}` : '⚠️ No Munsif'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {activeLoft && (
            <LoftFlightCard
              loft={activeLoft}
              rank={activeRank}
              tournament={tournament}
              expanded={true}
              onToggle={() => setSelectedLoftId(null)}
              isOwner={isOwner}
              canEdit={canEdit}
              onLogLanding={onLogLanding}
              onRemove={isOwner && !isRegClosed ? onRemove : null}
            />
          )}
        </>
      )}
    </div>
  );
}
