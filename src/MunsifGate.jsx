import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, calcBirdMinutes, formatHrsMins, calcDistanceMeters } from './tournamentUtils.js';

export default function MunsifGate({ tournament, user }) {
  const db = getFirestore();
  const authUser = user || getAuth().currentUser;
  const myEmail = (authUser?.email || '').trim().toLowerCase(), myUid = (authUser?.uid || '').trim().toLowerCase();
  const count = Number(tournament.birdsCount) || 7;
  const [birdOtps, setBirdOtps] = useState({}), [busyIdx, setBusyIdx] = useState(null);
  const { isMatchDay, isEnded } = getTourneyStatus(tournament);

  if (!isMatchDay || isEnded || (!myEmail && !myUid)) return null;
  const assigned = (tournament.lofts || []).filter((l) => [myEmail, myUid].includes((l.munsifId || '').trim().toLowerCase()));
  if (!assigned.length) return null;

  const saveUpdate = async (loftId, patch, logText) => {
    const updated = tournament.lofts.map((l) => {
      if (l.id !== loftId) return l;
      const next = { ...l, ...patch };
      next.totalMinutes = next.birds.reduce((sum, t) => sum + calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t), 0);
      return next;
    });
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), logText] });
  };

  const recordRoofTouch = (loft, idx) => {
    if ((birdOtps[`${loft.id}_${idx}`] || '').trim() !== loft.birdOtp) return alert(`Enter valid ${count}-digit OTP first.`);
    setBusyIdx(`${loft.id}_${idx}`);
    const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    navigator.geolocation?.getCurrentPosition(async (pos) => {
      const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6);
      const dist = calcDistanceMeters(loft.lat, loft.lng, lat, lng), ok = dist !== null && dist <= 100;
      const pending = [...(loft.pendingRoof || Array(count).fill(''))], gpsChecks = [...(loft.gpsChecks || Array(count).fill(null))];
      pending[idx] = hhmm; gpsChecks[idx] = { ok, dist, lat, lng };
      await saveUpdate(loft.id, { pendingRoof: pending, gpsChecks }, `${hhmm} | Form #${loft.serialNo} Bird #${idx + 1} ROOF TOUCH (Pending Cage) | GPS: ${dist}m`);
      setBusyIdx(null);
    }, () => { setBusyIdx(null); alert('Enable High Accuracy GPS.'); }, { enableHighAccuracy: true });
  };

  const confirmCage = async (loft, idx, action) => {
    const birds = [...loft.birds], pending = [...(loft.pendingRoof || Array(count).fill(''))];
    const roofTime = pending[idx];
    if (action === 'cage') {
      birds[idx] = roofTime; pending[idx] = '';
      await saveUpdate(loft.id, { birds, pendingRoof: pending }, `✅ PAKKA CAGE | Form #${loft.serialNo} Bird #${idx + 1} verified inside cage (Time: ${roofTime})`);
    } else if (action === 'flew') {
      pending[idx] = '';
      await saveUpdate(loft.id, { pendingRoof: pending }, `🔄 FLEW AGAIN | Form #${loft.serialNo} Bird #${idx + 1} left roof before cage entry (Reset)`);
    } else if (action === 'falcon') {
      birds[idx] = 'VOID'; pending[idx] = '';
      await saveUpdate(loft.id, { birds, pendingRoof: pending }, `🦅 FALCON/LOST | Form #${loft.serialNo} Bird #${idx + 1} voided before cage entry`);
    }
  };

  return (
    <div>
      {assigned.map((loft) => {
        const { isCancelled } = getReleaseStatus(tournament, loft);
        if (isCancelled || !loft.birdsLocked) return null;
        return (
          <div key={loft.id} style={{ ...s.card, borderLeft: '4px solid #16a34a' }}>
            <strong>🛡️ Munsif Cage Verification: Form #{loft.serialNo} — {loft.loftName} (OTP: {loft.birdOtp})</strong>
            {loft.birds.map((finalTime, i) => {
              const key = `${loft.id}_${i}`, pend = loft.pendingRoof?.[i];
              return (
                <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid #e2e8f0', fontSize: '12px' }}>
                  <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
                    <span><strong>#{i + 1}</strong> {loft.pigeonList?.[i]?.breed} ({loft.pigeonList?.[i]?.ring})</span>
                    {finalTime === 'VOID' ? <strong style={{ color: '#dc2626' }}>🦅 VOID / FALCON (0m)</strong>
                      : finalTime ? <strong style={{ color: '#15803d' }}>✅ IN CAGE: {finalTime} ({formatHrsMins(calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, finalTime))})</strong>
                      : pend ? <strong style={{ color: '#d97706' }}>⏳ ON ROOF: {pend} (Not Counted Yet)</strong>
                      : <div style={{ display: 'flex', gap: '4px' }}><input style={{ ...s.input, width: '85px', padding: '4px' }} maxLength={count} placeholder="OTP" value={birdOtps[key] || ''} onChange={(e) => setBirdOtps({ ...birdOtps, [key]: e.target.value })} /><button disabled={busyIdx === key} style={{ ...s.darkBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => recordRoofTouch(loft, i)}>1. Roof Touch</button></div>}
                  </div>
                  {pend && !finalTime && (
                    <div style={{ ...s.row, gap: '6px', marginTop: '5px' }}>
                      <button style={{ ...s.greenBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => confirmCage(loft, i, 'cage')}>✅ 2. Confirm Inside Cage</button>
                      <button style={{ ...s.darkBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => confirmCage(loft, i, 'flew')}>🔄 Flew Again (Reset)</button>
                      <button style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => confirmCage(loft, i, 'falcon')}>🦅 Falcon / Lost</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
