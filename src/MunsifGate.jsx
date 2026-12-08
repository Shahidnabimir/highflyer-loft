import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, getTomorrowStr, calcBirdMinutes, formatHrsMins, calcDistanceMeters } from './tournamentUtils.js';

export default function MunsifGate({ tournament, user }) {
  const db = getFirestore();
  const authUser = user || getAuth().currentUser;
  const myEmail = (authUser?.email || '').trim().toLowerCase(), myUid = (authUser?.uid || '').trim().toLowerCase();
  const count = Number(tournament.birdsCount) || 7;
  const [drafts, setDrafts] = useState({}), [birdOtps, setBirdOtps] = useState({}), [busyIdx, setBusyIdx] = useState(null);
  const { isMatchDay, isEnded } = getTourneyStatus(tournament);

  if (!isMatchDay || isEnded || (!myEmail && !myUid)) return null;
  const assigned = (tournament.lofts || []).filter((l) => [myEmail, myUid].includes((l.munsifId || '').trim().toLowerCase()));
  if (!assigned.length) return null;

  const lockMorningBirds = async (loft) => {
    if (getReleaseStatus(tournament, loft).isCancelled) return alert('7-minute release window expired. Loft is cancelled.');
    const list = drafts[loft.id] || loft.pigeonList || Array.from({ length: count }, () => ({ breed: '', ring: '' }));
    if (list.some((p) => !p.breed?.trim() || !p.ring?.trim())) return alert('Fill Breed & Ring/Mohar for all birds first.');
    const min = Math.pow(10, count - 1), birdOtp = String(Math.floor(min + Math.random() * 9 * min));
    const updated = tournament.lofts.map((l) => (l.id === loft.id ? { ...l, pigeonList: list, birdsLocked: true, birdOtp } : l));
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), `UDAAN LOCKED | Form #${loft.serialNo} released by Munsif ${loft.munsif}`] });
  };

  const postponeRain = async (loft) => {
    const nextDate = getTomorrowStr();
    if (!window.confirm(`🌧️ Reject today's flight due to rain/clouds and move Form #${loft.serialNo} (${loft.loftName}) to tomorrow (${nextDate})?`)) return;
    const updated = tournament.lofts.map((l) => (l.id === loft.id ? { ...l, rescheduledDate: nextDate, birdsLocked: false, birdOtp: '', birds: Array(count).fill(''), gpsChecks: Array(count).fill(null), totalMinutes: 0 } : l));
    const log = `🌧️ RAIN POSTPONE | Form #${loft.serialNo} (${loft.loftName}) rejected for weather & moved to ${nextDate} by Munsif ${loft.munsif}`;
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), log] });
  };

  const submitOtpAndTrackGps = (loft, idx) => {
    if ((birdOtps[`${loft.id}_${idx}`] || '').trim() !== loft.birdOtp) return alert(`Invalid ${count}-digit Bird OTP.`);
    setBusyIdx(`${loft.id}_${idx}`);
    const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    navigator.geolocation?.getCurrentPosition(async (pos) => {
      const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6), dist = calcDistanceMeters(loft.lat, loft.lng, lat, lng), ok = dist !== null && dist <= 100;
      const updated = tournament.lofts.map((l) => {
        if (l.id !== loft.id) return l;
        const birds = [...l.birds], gpsChecks = [...(l.gpsChecks || Array(count).fill(null))];
        birds[idx] = hhmm; gpsChecks[idx] = { ok, dist, lat, lng };
        return { ...l, birds, gpsChecks, totalMinutes: birds.reduce((sum, t) => sum + calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t), 0) };
      });
      await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), `${hhmm} | Form #${loft.serialNo} Bird #${idx + 1} landed | GPS: ${ok ? 'OK' : 'FLAG'} (${dist}m)`] });
      setBusyIdx(null);
    }, () => { setBusyIdx(null); alert('Enable High Accuracy GPS.'); }, { enableHighAccuracy: true });
  };

  return (
    <div>
      {assigned.map((loft) => {
        const { deadlineStr, isCancelled } = getReleaseStatus(tournament, loft);
        const list = drafts[loft.id] || loft.pigeonList || Array.from({ length: count }, () => ({ breed: '', ring: '' }));
        return (
          <div key={loft.id} style={{ ...s.card, borderLeft: isCancelled ? '4px solid #dc2626' : '4px solid #16a34a' }}>
            <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>🛡️ Munsif Duty: Form #{loft.serialNo} — {loft.loftName}</strong>
              {!isCancelled && <button style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => postponeRain(loft)}>🌧️ Rain: Move to Next Day</button>}
            </div>
            {isCancelled ? <div style={{ marginTop: '6px', color: '#991b1b', fontWeight: 'bold', fontSize: '12px' }}>❌ LOFT CANCELLED — Missed 7-min Udaan deadline ({deadlineStr}).</div>
              : !loft.birdsLocked ? (
                <div style={{ marginTop: '8px' }}>
                  <div style={{ fontSize: '12px', color: '#b45309', marginBottom: '4px' }}>⏱️ Lock before {deadlineStr} (7-min limit)</div>
                  {list.map((p, i) => (
                    <div key={i} style={{ ...s.row, marginBottom: '4px' }}><span>#{i + 1}</span>
                      <input style={s.input} placeholder="Breed *" value={p.breed} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], breed: e.target.value }; setDrafts({ ...drafts, [loft.id]: n }); }} />
                      <input style={s.input} placeholder="Ring/Mohar *" value={p.ring} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], ring: e.target.value }; setDrafts({ ...drafts, [loft.id]: n }); }} />
                    </div>
                  ))}
                  <button style={s.greenBtn} onClick={() => lockMorningBirds(loft)}>🔒 Lock Birds & Get {count}-Digit OTP</button>
                </div>
              ) : (
                <div style={{ marginTop: '8px' }}>
                  <div style={{ padding: '5px', background: '#fef9c3', fontSize: '12px', marginBottom: '6px' }}>🔑 <strong>OTP:</strong> <strong>{loft.birdOtp}</strong></div>
                  {loft.birds.map((time, i) => {
                    const key = `${loft.id}_${i}`, gps = loft.gpsChecks?.[i];
                    return (
                      <div key={i} style={{ ...s.row, justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #e2e8f0', fontSize: '12px' }}>
                        <span><strong>#{i + 1}</strong> {loft.pigeonList?.[i]?.breed} ({loft.pigeonList?.[i]?.ring})</span>
                        {time ? <strong>🔒 {time} ({formatHrsMins(calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, time))})</strong>
                          : <div style={{ display: 'flex', gap: '4px' }}><input style={{ ...s.input, width: '90px', padding: '4px' }} maxLength={count} placeholder="OTP" value={birdOtps[key] || ''} onChange={(e) => setBirdOtps({ ...birdOtps, [key]: e.target.value })} /><button disabled={busyIdx === key} style={{ ...s.greenBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => submitOtpAndTrackGps(loft, i)}>Land</button></div>}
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
