import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, getLoftDate, getLoftTimes, getTomorrowStr, calcBirdMinutes, formatHrsMins, calcDistanceMeters } from './tournamentUtils.js';
import MunsifMorningLock from './MunsifMorningLock.jsx';
import ConfirmActionBox from './ConfirmActionBox.jsx';

export default function MunsifGate({ tournament, user }) {
  const db = getFirestore();
  const authUser = user || getAuth().currentUser;
  const myEmail = (authUser?.email || '').trim().toLowerCase(), myUid = (authUser?.uid || '').trim().toLowerCase();
  const count = Number(tournament.birdsCount) || 7;
  const [sharedOtp, setSharedOtp] = useState({}), [busyIdx, setBusyIdx] = useState(null), [pendingAct, setPendingAct] = useState({});
  const { isEnded } = getTourneyStatus(tournament);

  if (isEnded || (!myEmail && !myUid)) return null;
  const assigned = (tournament.lofts || []).filter((l) => [myEmail, myUid].includes((l.munsifId || '').trim().toLowerCase()));
  if (!assigned.length) return null;

  const saveUpdate = async (loftId, patch, logText) => {
    const updated = tournament.lofts.map((l) => {
      if (l.id !== loftId) return l;
      const next = { ...l, ...patch };
      const { releaseTime, borderLine } = getLoftTimes(tournament, next);
      next.totalMinutes = next.birds.reduce((sum, t) => sum + calcBirdMinutes(releaseTime, borderLine, tournament.endTime, t), 0);
      return next;
    });
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), logText] });
  };

  const stageRoofTouch = (loft, idx) => {
    if ((sharedOtp[loft.id] || '').trim() !== loft.birdOtp) return alert(`Enter your ${count}-digit Loft OTP first.`);
    setPendingAct({ ...pendingAct, [loft.id]: { label: `Bird #${idx + 1} Roof Touch + GPS Check`, run: () => new Promise((resolve) => {
      setBusyIdx(`${loft.id}_${idx}`);
      const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      navigator.geolocation?.getCurrentPosition(async (pos) => {
        const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6), dist = calcDistanceMeters(loft.lat, loft.lng, lat, lng);
        const pending = [...(loft.pendingRoof || Array(count).fill(''))], gpsChecks = [...(loft.gpsChecks || Array(count).fill(null))];
        pending[idx] = hhmm; gpsChecks[idx] = { ok: dist !== null && dist <= 100, dist, lat, lng };
        await saveUpdate(loft.id, { pendingRoof: pending, gpsChecks }, `${hhmm} | Form #${loft.serialNo} Bird #${idx + 1} ROOF TOUCH (Pending Cage) | GPS: ${dist}m`);
        setBusyIdx(null); resolve();
      }, () => { setBusyIdx(null); alert('Enable High Accuracy GPS.'); resolve(); }, { enableHighAccuracy: true });
    }) } });
  };


  const stageCageAction = (loft, idx, action) => {
    const labels = { cage: `Bird #${idx + 1} Confirm Inside Cage (${loft.pendingRoof?.[idx]})`, flew: `Bird #${idx + 1} Flew Again (Reset Roof Touch)`, falcon: `Bird #${idx + 1} Falcon / Lost (VOID 0m)` };
    setPendingAct({ ...pendingAct, [loft.id]: { label: labels[action], run: async () => {
      const birds = [...loft.birds], pending = [...(loft.pendingRoof || Array(count).fill(''))], roofTime = pending[idx];
      if (action === 'cage') { birds[idx] = roofTime; pending[idx] = ''; await saveUpdate(loft.id, { birds, pendingRoof: pending }, `✅ PAKKA CAGE | Form #${loft.serialNo} Bird #${idx + 1} inside cage (${roofTime})`); }
      else if (action === 'flew') { pending[idx] = ''; await saveUpdate(loft.id, { pendingRoof: pending }, `🔄 FLEW AGAIN | Form #${loft.serialNo} Bird #${idx + 1} left roof before cage (Reset)`); }
      else if (action === 'falcon') { birds[idx] = 'VOID'; pending[idx] = ''; await saveUpdate(loft.id, { birds, pendingRoof: pending }, `🦅 FALCON/LOST | Form #${loft.serialNo} Bird #${idx + 1} voided before cage`); }
    } } });
  };

  return (
    <div>
      {assigned.map((loft) => {
        const { isToday, isCancelled } = getReleaseStatus(tournament, loft);
        if (!loft.birdsLocked) {
          return (
            <div key={loft.id}>
              {!isToday && <div style={{ ...s.card, background: '#eff6ff', borderLeft: '4px solid #1e3a8a', fontSize: '12px', color: '#1e3a8a', marginBottom: '6px' }}>👁️ <strong>Munsif Preview Mode:</strong> Flight scheduled for <strong>{getLoftDate(tournament, loft)}</strong>. Review your steps below before 6:00 AM on game day.</div>}
              {isToday && isCancelled && <div style={{ ...s.card, background: '#fef2f2', borderLeft: '4px solid #dc2626', fontSize: '12px', color: '#991b1b', marginBottom: '6px' }}>⚠️ <strong>Past 6:00 AM Game-Day Cutoff:</strong> Morning lock window for today has passed.</div>}
              <MunsifMorningLock tournament={tournament} loft={loft} count={count} onSaveUpdate={saveUpdate} isPreview={!isToday} />
            </div>
          );
        }
        const otpReady = (sharedOtp[loft.id] || '').trim() === loft.birdOtp, { releaseTime, borderLine } = getLoftTimes(tournament, loft), act = pendingAct[loft.id];
        return (
          <div key={loft.id} style={{ ...s.card, borderLeft: '4px solid #16a34a' }}>
            <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>🛡️ Form #{loft.serialNo} — {loft.loftName}</strong>
              <button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => setPendingAct({ ...pendingAct, [loft.id]: { label: `🌧️ Weather Postpone — Move Form #${loft.serialNo} to tomorrow`, run: () => saveUpdate(loft.id, { rescheduledDate: getTomorrowStr(), birdsLocked: false, birdOtp: '', actualReleaseTime: '', pendingRoof: Array(count).fill(''), birds: Array(count).fill(''), gpsChecks: Array(count).fill(null), totalMinutes: 0 }, `🌧️ RAIN POSTPONE | Form #${loft.serialNo} moved to next day`) } })}>🌧️ Rain: Next Day</button>
            </div>
            <div style={{ padding: '6px', background: '#fef9c3', borderRadius: '6px', fontSize: '12px', margin: '6px 0' }}>
              🔑 <strong>Same OTP for All {count} Birds:</strong> <strong>{loft.birdOtp}</strong>
              <input style={{ ...s.input, marginTop: '4px' }} maxLength={count} placeholder={`Enter ${count}-Digit OTP once to unlock all birds`} value={sharedOtp[loft.id] || ''} onChange={(e) => setSharedOtp({ ...sharedOtp, [loft.id]: e.target.value })} />
            </div>
            {loft.birds.map((finalTime, i) => {
              const pend = loft.pendingRoof?.[i];
              return (
                <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid #e2e8f0', fontSize: '12px' }}>
                  <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
                    <span><strong>#{i + 1}</strong> {loft.pigeonList?.[i]?.breed} ({loft.pigeonList?.[i]?.ring})</span>
                    {finalTime === 'VOID' ? <strong style={{ color: '#dc2626' }}>🦅 VOID (0m)</strong> : finalTime ? <strong style={{ color: '#15803d' }}>✅ IN CAGE: {finalTime} ({formatHrsMins(calcBirdMinutes(releaseTime, borderLine, tournament.endTime, finalTime))})</strong> : pend ? <strong style={{ color: '#d97706' }}>⏳ ON ROOF: {pend} (Pending Cage)</strong> : <button type="button" disabled={!otpReady || busyIdx === `${loft.id}_${i}`} style={{ ...s.darkBtn, padding: '4px 8px', fontSize: '11px', opacity: otpReady ? 1 : 0.5 }} onClick={() => stageRoofTouch(loft, i)}>1. Roof Touch + GPS</button>}
                  </div>
                  {pend && !finalTime && <div style={{ ...s.row, gap: '6px', marginTop: '5px' }}><button type="button" style={{ ...s.greenBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => stageCageAction(loft, i, 'cage')}>✅ 2. Confirm Inside Cage</button><button type="button" style={{ ...s.darkBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => stageCageAction(loft, i, 'flew')}>🔄 Flew Again</button><button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => stageCageAction(loft, i, 'falcon')}>🦅 Falcon/Lost</button></div>}
                </div>
              );
            })}
            <ConfirmActionBox pending={act} onCancel={() => setPendingAct({ ...pendingAct, [loft.id]: null })} onConfirm={async () => { await act.run(); setPendingAct({ ...pendingAct, [loft.id]: null }); }} />
          </div>
        );
      })}
    </div>
  );
}
