import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, calcBirdMinutes, formatHrsMins, calcDistanceMeters } from './tournamentUtils.js';

export default function MunsifGate({ tournament, user }) {
  const db = getFirestore();
  const authUser = user || getAuth().currentUser;
  const myEmail = (authUser?.email || '').trim().toLowerCase();
  const myUid = (authUser?.uid || '').trim().toLowerCase();
  const count = Number(tournament.birdsCount) || 7;
  const [drafts, setDrafts] = useState({});
  const [birdOtps, setBirdOtps] = useState({});
  const [busyIdx, setBusyIdx] = useState(null);
  const { isMatchDay, isEnded } = getTourneyStatus(tournament);

  if (!isMatchDay || isEnded || (!myEmail && !myUid)) return null;
  const assigned = (tournament.lofts || []).filter((l) => {
    const t = (l.munsifId || '').trim().toLowerCase();
    return t && (t === myEmail || t === myUid);
  });
  if (!assigned.length) return null;

  const lockMorningBirds = async (loft) => {
    if (getReleaseStatus(tournament, loft).isCancelled) return alert('7-minute release window expired. Loft is cancelled.');
    const list = drafts[loft.id] || loft.pigeonList || Array.from({ length: count }, () => ({ breed: '', ring: '' }));
    if (list.some((p) => !p.breed?.trim() || !p.ring?.trim())) return alert('Fill Breed & Ring/Mohar for all birds first.');
    const min = Math.pow(10, count - 1);
    const birdOtp = String(Math.floor(min + Math.random() * 9 * min));
    const updated = tournament.lofts.map((l) => (l.id === loft.id ? { ...l, pigeonList: list, birdsLocked: true, birdOtp } : l));
    const log = `UDAAN LOCKED | Form #${loft.serialNo} (${loft.loftName}) released within 7m limit by Munsif ${loft.munsif}`;
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), log] });
  };

  const submitOtpAndTrackGps = (loft, idx) => {
    if (getReleaseStatus(tournament, loft).isCancelled) return alert('Loft is cancelled due to late release.');
    if ((birdOtps[`${loft.id}_${idx}`] || '').trim() !== loft.birdOtp) return alert(`Invalid ${count}-digit Bird OTP.`);
    if (!navigator.geolocation) return alert('Turn ON Phone Location (GPS) to record landing.');
    setBusyIdx(`${loft.id}_${idx}`);
    const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6);
      const dist = calcDistanceMeters(loft.lat, loft.lng, lat, lng), ok = dist !== null && dist <= 100;
      const updated = tournament.lofts.map((l) => {
        if (l.id !== loft.id) return l;
        const birds = [...l.birds], gpsChecks = [...(l.gpsChecks || Array(count).fill(null))];
        birds[idx] = hhmm; gpsChecks[idx] = { ok, dist, lat, lng };
        const totalMinutes = birds.reduce((sum, t) => sum + calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t), 0);
        return { ...l, birds, gpsChecks, totalMinutes };
      });
      const log = `${hhmm} | Form #${loft.serialNo} Bird #${idx + 1} OTP verified & GPS tracked (${lat}, ${lng} | ${dist}m)`;
      await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), log] });
      setBusyIdx(null);
    }, () => { setBusyIdx(null); alert('GPS failed—enable High Accuracy Location.'); }, { enableHighAccuracy: true, timeout: 10000 });
  };

  return (
    <div>
      {assigned.map((loft) => {
        const { deadlineStr, isCancelled } = getReleaseStatus(tournament, loft);
        const list = drafts[loft.id] || loft.pigeonList || Array.from({ length: count }, () => ({ breed: '', ring: '' }));
        return (
          <div key={loft.id} style={{ ...s.card, borderLeft: isCancelled ? '4px solid #dc2626' : '4px solid #16a34a' }}>
            <strong>🛡️ Munsif Duty: Form #{loft.serialNo} — {loft.loftName}</strong>
            {isCancelled ? (
              <div style={{ marginTop: '8px', padding: '8px', background: '#fee2e2', color: '#991b1b', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px' }}>
                ❌ LOFT CANCELLED & OUT OF GAME — Birds were not released within 7 minutes of Udaan (Deadline: {deadlineStr}).
              </div>
            ) : !loft.birdsLocked ? (
              <div style={{ marginTop: '8px' }}>
                <div style={{ fontSize: '12px', color: '#b45309', fontWeight: 'bold', marginBottom: '6px' }}>⏱️ Strict 7-Min Limit: Release & Lock before {deadlineStr} or loft is cancelled!</div>
                {list.map((p, i) => (
                  <div key={i} style={{ ...s.row, marginBottom: '4px' }}>
                    <span>#{i + 1}</span>
                    <input style={s.input} placeholder="Breed / Color *" value={p.breed} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], breed: e.target.value }; setDrafts({ ...drafts, [loft.id]: n }); }} />
                    <input style={s.input} placeholder="Ring / Mohar *" value={p.ring} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], ring: e.target.value }; setDrafts({ ...drafts, [loft.id]: n }); }} />
                  </div>
                ))}
                <button style={s.greenBtn} onClick={() => lockMorningBirds(loft)}>🔒 Release & Lock Birds (Get {count}-Digit OTP)</button>
              </div>
            ) : (
              <div style={{ marginTop: '8px' }}>
                <div style={{ padding: '6px', background: '#fef9c3', borderRadius: '6px', fontSize: '12px', marginBottom: '6px' }}>🔑 <strong>Assigned OTP:</strong> <strong>{loft.birdOtp}</strong></div>
                {loft.birds.map((time, i) => {
                  const key = `${loft.id}_${i}`, gps = loft.gpsChecks?.[i];
                  return (
                    <div key={i} style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #e2e8f0', fontSize: '12px', gap: '6px' }}>
                      <span><strong>#{i + 1}</strong> {loft.pigeonList?.[i]?.breed} ({loft.pigeonList?.[i]?.ring})</span>
                      {time ? <strong style={{ color: gps?.ok ? '#15803d' : '#b91c1c' }}>🔒 {time} | 📍 {gps?.lat}, {gps?.lng}</strong>
                        : <div style={{ display: 'flex', gap: '4px' }}><input style={{ ...s.input, width: '95px', padding: '4px' }} maxLength={count} placeholder="OTP" value={birdOtps[key] || ''} onChange={(e) => setBirdOtps({ ...birdOtps, [key]: e.target.value })} /><button disabled={busyIdx === key} style={{ ...s.greenBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => submitOtpAndTrackGps(loft, i)}>Verify & Land</button></div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

