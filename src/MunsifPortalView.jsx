import React, { useState } from 'react';
import { s } from './styles.js';
import { getLoftDate, getReleaseStatus, formatTime12h } from './tournamentUtils.js';

export default function MunsifPortalView({ user, tournaments, canOrganise = false, isMyOrg, onOpenTourney, onRequestOrganise }) {
  const [copied, setCopied] = useState(false);
  const myEmail = (user?.email || '').toLowerCase().trim();
  const myUid = (user?.uid || '').toLowerCase().trim();

  const assignments = [];
  tournaments.forEach((t) => {
    (t.lofts || []).forEach((l) => {
      const mId = (l.munsifId || '').toLowerCase().trim();
      const isAssignedToMe = Boolean(mId && (mId === myEmail || mId === myUid));
      const isOrgAccess = Boolean(canOrganise && isMyOrg && isMyOrg(t));
      if (isAssignedToMe || isOrgAccess) {
        assignments.push({ tournament: t, loft: l, isAssignedToMe });
      }
    });
  });

  const hasPortalAccess = canOrganise || assignments.length > 0;

  const copyMyId = () => {
    navigator.clipboard?.writeText(user?.email || user?.uid || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ color: '#0f172a' }}>
      <div style={{ ...s.card, borderLeft: '4px solid #1e3a8a', background: '#eff6ff', marginBottom: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <strong style={{ fontSize: '14px', color: '#1e3a8a' }}>🛡️ Munsif Login Portal</strong>
            <div style={{ fontSize: '11px', color: '#334155', marginTop: '2px' }}>
              Logged in as: <strong>{user?.email || user?.uid}</strong> {canOrganise ? '• Organiser Access Unlocked' : ''}
            </div>
          </div>
          <button type="button" onClick={copyMyId} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #1e3a8a', background: '#fff', color: '#1e3a8a', fontWeight: 700, fontSize: '11px', cursor: 'pointer' }}>
            {copied ? '✅ Copied!' : '📋 Copy My Munsif ID'}
          </button>
        </div>
      </div>

      {!hasPortalAccess ? (
        <div style={{ ...s.card, borderLeft: '4px solid #d97706', textAlign: 'center', color: '#78350f', fontSize: '13px', lineHeight: 1.6 }}>
          <strong>🔒 Munsif Portal Locked</strong>
          <div style={{ fontSize: '12px', marginTop: '4px', color: '#475569' }}>
            Munsif Portal opens only if you have <strong>Tournament Organiser approval</strong> or an organiser assigns your Gmail as Munsif on a loft.
          </div>
          {onRequestOrganise && (
            <button type="button" onClick={onRequestOrganise} style={{ ...s.greenBtn, marginTop: '10px', padding: '8px 14px', fontSize: '12px' }}>
              🛡️ Request Tournament Organiser Approval
            </button>
          )}
        </div>
      ) : assignments.length === 0 ? (
        <div style={{ ...s.card, textAlign: 'center', color: '#475569', fontSize: '13px', lineHeight: 1.6 }}>
          <strong>✅ Munsif Portal Unlocked (No Lofts Scheduled Yet)</strong>
          <div style={{ fontSize: '12px', marginTop: '4px' }}>
            Register lofts inside your tournament and assign Munsifs—they will appear right here for live match-day duty.
          </div>
        </div>
      ) : (
        assignments.map(({ tournament, loft }) => {
          const flightDate = getLoftDate(tournament, loft);
          const { isToday, isCancelled } = getReleaseStatus(tournament, loft);
          return (
            <div key={`${tournament.id}_${loft.id}`} style={{ ...s.card, borderLeft: isToday ? '4px solid #16a34a' : '4px solid #64748b', marginBottom: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <strong style={{ fontSize: '15px', color: '#dc2626', textTransform: 'uppercase' }}>{tournament.name}</strong>
                <span style={{ padding: '3px 8px', borderRadius: '10px', fontSize: '10px', fontWeight: 800, background: isCancelled ? '#dc2626' : isToday ? '#16a34a' : '#475569', color: '#fff' }}>
                  {isCancelled ? 'OUT (>7m)' : isToday ? 'TODAY — ACTIVE DUTY' : `DATE: ${flightDate}`}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: '#1e293b', marginTop: '6px', lineHeight: 1.5 }}>
                <div>🏠 <strong>Loft:</strong> {loft.loftName} (Form #{loft.serialNo || '01'}) • <strong>Munsif:</strong> {loft.munsif || 'Not Assigned'}</div>
                <div>⏰ <strong>Flight Date:</strong> {flightDate || 'TBD'} | <strong>Udaan:</strong> {formatTime12h(tournament.releaseTime)} | <strong>Cut-off:</strong> {formatTime12h(tournament.endTime)}</div>
              </div>
              <button
                type="button"
                onClick={() => onOpenTourney(tournament.id)}
                style={{ ...s.greenBtn, marginTop: '8px', padding: '8px 12px', fontSize: '12px', background: isToday ? '#16a34a' : '#1e3a8a' }}
              >
                {isToday ? '🛡️ Open Munsif Duty & GPS Gate' : '👁️ Open Scoreboard & Munsif View'}
              </button>
            </div>
          );
        })
      )}
    </div>
  );
}
