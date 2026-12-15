import React, { useState, useEffect } from 'react';
import { s } from './styles.js';
import { getLoftDate, getReleaseStatus, formatTime12h, calcDistanceMeters } from './tournamentUtils.js';

export default function MunsifPortalView({ user, tournaments, canOrganise = false, isMyOrg, onOpenTourney }) {
  const [copied, setCopied] = useState(false);
  const [coords, setCoords] = useState(null);
  const [gpsErr, setGpsErr] = useState(false);
  const myId = user?.email || user?.uid || 'N/A';
  const myEmail = (user?.email || '').toLowerCase().trim(), myUid = (user?.uid || '').toLowerCase().trim();

  const checkGps = () => {
    if (!navigator.geolocation) return setGpsErr(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }); setGpsErr(false); },
      () => setGpsErr(true),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => { checkGps(); }, []);

  const copyMyId = () => { navigator.clipboard?.writeText(myId); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  const assignments = [];
  tournaments.forEach((t) => {
    (t.lofts || []).forEach((l) => {
      const mId = (l.munsifId || '').toLowerCase().trim();
      const isAssignedToMe = Boolean(mId && (mId === myEmail || mId === myUid));
      if (isAssignedToMe || (canOrganise && isMyOrg && isMyOrg(t))) assignments.push({ tournament: t, loft: l });
    });
  });

  if (!canOrganise && assignments.length === 0) {
    return (
      <div style={{ ...s.card, borderLeft: '4px solid #1e3a8a', textAlign: 'center', color: '#0f172a' }}>
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Your Munsif ID</div>
        <div style={{ margin: '8px 0', padding: '10px', background: '#f1f5f9', borderRadius: '8px', fontFamily: 'monospace', fontSize: '14px', fontWeight: 800, wordBreak: 'break-all', userSelect: 'all' }}>{myId}</div>
        <button type="button" onClick={copyMyId} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #1e3a8a', background: '#fff', color: '#1e3a8a', fontWeight: 700, fontSize: '12px', cursor: 'pointer' }}>{copied ? '✅ Copied!' : '📋 Copy Munsif ID'}</button>
      </div>
    );
  }


  return (
    <div style={{ color: '#0f172a' }}>
      <div style={{ ...s.card, borderLeft: '4px solid #1e3a8a', background: '#eff6ff', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <strong style={{ fontSize: '14px', color: '#1e3a8a' }}>🛡️ Munsif Portal</strong>
          <div style={{ fontSize: '11px', color: '#334155', marginTop: '2px' }}>ID: <strong>{myId}</strong> {canOrganise ? '• Organiser' : '• Duty Assigned'}</div>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button type="button" onClick={checkGps} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #0284c7', background: '#fff', color: '#0284c7', fontWeight: 700, fontSize: '11px', cursor: 'pointer' }}>📍 Refresh GPS</button>
          <button type="button" onClick={copyMyId} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #1e3a8a', background: '#fff', color: '#1e3a8a', fontWeight: 700, fontSize: '11px', cursor: 'pointer' }}>{copied ? '✅ Copied!' : '📋 Copy ID'}</button>
        </div>
      </div>

      {assignments.length === 0 ? (
        <div style={{ ...s.card, textAlign: 'center', color: '#475569', fontSize: '13px' }}>
          <strong>✅ Munsif Portal Unlocked (No Lofts Scheduled Yet)</strong>
          <div style={{ fontSize: '12px', marginTop: '4px' }}>Assign a Munsif ID to a loft before 6:00 AM on game day—duties will appear here immediately.</div>
        </div>
      ) : assignments.map(({ tournament, loft }) => {
        const flightDate = getLoftDate(tournament, loft), { isToday, isCancelled } = getReleaseStatus(tournament, loft);
        const dist = coords ? calcDistanceMeters(loft.lat, loft.lng, coords.lat, coords.lng) : null;
        const gpsSafe = Boolean(!gpsErr && dist !== null && dist <= 100);
        return (
          <div key={`${tournament.id}_${loft.id}`} style={{ ...s.card, borderLeft: isToday ? '4px solid #16a34a' : '4px solid #1e3a8a', marginBottom: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <strong style={{ fontSize: '15px', color: '#dc2626', textTransform: 'uppercase' }}>{tournament.name}</strong>
              <span style={{ padding: '3px 8px', borderRadius: '10px', fontSize: '10px', fontWeight: 800, background: isCancelled ? '#dc2626' : isToday ? '#16a34a' : '#1e3a8a', color: '#fff' }}>{isCancelled ? 'OUT (>6 AM)' : isToday ? 'TODAY — ACTIVE DUTY' : `DATE: ${flightDate}`}</span>
            </div>
            <div style={{ fontSize: '12px', color: '#1e293b', marginTop: '6px' }}>🏠 <strong>{loft.loftName}</strong> (Form #{loft.serialNo || '01'}) • Munsif: <strong>{loft.munsif || 'Assigned'}</strong></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
              <div style={{ padding: '8px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #cbd5e1', fontSize: '11px' }}>
                <div style={{ fontWeight: 800, color: '#0f172a' }}>⏰ Game Day 6:00 AM Rule</div>
                <div style={{ color: '#334155', marginTop: '2px' }}>Date: <strong>{flightDate || 'TBD'}</strong></div>
                <div style={{ color: '#b45309', fontWeight: 700 }}>Udaan: {formatTime12h(tournament.releaseTime)} • Lock before 6:00 AM</div>
              </div>
              <div style={{ padding: '8px', borderRadius: '8px', background: gpsSafe ? '#dcfce7' : '#fee2e2', border: `1px solid ${gpsSafe ? '#16a34a' : '#dc2626'}`, fontSize: '11px', color: gpsSafe ? '#14532d' : '#7f1d1d' }}>
                <div style={{ fontWeight: 800 }}>{gpsSafe ? '🟢 SAFE: Within 100m' : '🔴 UNSAFE / GPS OFF'}</div>
                <div style={{ marginTop: '2px' }}>{gpsErr ? 'Turn ON Location / GPS' : dist !== null ? `Distance: ${dist}m (Limit: 100m)` : 'Checking GPS...'}</div>
              </div>
            </div>
            <button type="button" onClick={() => onOpenTourney(tournament.id)} style={{ ...s.greenBtn, marginTop: '8px', padding: '8px 12px', fontSize: '12px', background: isToday ? '#16a34a' : '#1e3a8a' }}>{isToday ? '🛡️ Open Munsif Duty & GPS Gate' : '👁️ Preview Loft & Rules Before Game Day'}</button>
          </div>
        );
      })}
    </div>
  );
}
