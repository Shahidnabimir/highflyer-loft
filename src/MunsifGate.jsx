import React, { useState, useEffect } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, getLoftDate, getLoftTimes, getTomorrowStr, calcBestBirdsTotal, calcDistanceMeters, formatTime12h } from './tournamentUtils.js';
import MunsifMorningLock from './MunsifMorningLock.jsx';
import ConfirmActionBox from './ConfirmActionBox.jsx';
import MunsifLoftSummary from './MunsifLoftSummary.jsx';

const ADMIN_EMAIL = 'zoho5780@gmail.com';

export default function MunsifGate({ tournament, user }) {
  const db = getFirestore();
  const authUser = user || getAuth().currentUser;
  const myEmail = (authUser?.email || '').trim().toLowerCase(), myUid = (authUser?.uid || '').trim().toLowerCase();
  const isAdmin = myEmail === ADMIN_EMAIL;
  const totalBirds = Number(tournament.totalBirds || tournament.birdsCount) || 7;
  const countedBirds = Math.min(Number(tournament.countedBirds) || totalBirds, totalBirds);
  const [coords, setCoords] = useState(null), [pendingAct, setPendingAct] = useState({});
  const { isEnded } = getTourneyStatus(tournament);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (p) => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => {},
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  if (!isAdmin && (isEnded || (!myEmail && !myUid))) return null;
  const assigned = isAdmin
    ? (tournament.lofts || [])
    : (tournament.lofts || []).filter((l) => [myEmail, myUid].includes((l.munsifId || '').trim().toLowerCase()));
  if (!assigned.length) return null;

  const saveUpdate = async (loftId, patch, logText) => {
    const updated = tournament.lofts.map((l) => {
      if (l.id !== loftId) return l;
      const next = { ...l, ...patch };
      const { releaseTime, borderLine } = getLoftTimes(tournament, next);
      const { totalMinutes } = calcBestBirdsTotal(next.birds || [], releaseTime, borderLine, tournament.endTime, countedBirds);
      next.totalMinutes = totalMinutes;
      return next;
    });
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), logText] });
  };

  const stageRoofTouch = (loft, idx) => {
    if (loft.firstRoofTimes?.[idx]) return;
    const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dist = coords ? calcDistanceMeters(loft.lat, loft.lng, coords.lat, coords.lng) : null;
    setPendingAct({ ...pendingAct, [loft.id]: {
      key: `roof_${idx}`,
      label: `Bird #${idx + 1} First Roof Touch (${formatTime12h(hhmm)})`,
      run: async () => {
        const firstRoof = [...(loft.firstRoofTimes || Array(totalBirds).fill(''))], gpsChecks = [...(loft.gpsChecks || Array(totalBirds).fill(null))], status = [...(loft.birdStatuses || Array(totalBirds).fill(''))];
        firstRoof[idx] = hhmm; status[idx] = 'ON_ROOF';
        gpsChecks[idx] = { ok: dist !== null && dist <= 100, dist, lat: coords?.lat || null, lng: coords?.lng || null };
        await saveUpdate(loft.id, { firstRoofTimes: firstRoof, birdStatuses: status, gpsChecks }, `${hhmm} | Form #${loft.serialNo} Bird #${idx + 1} 1ST ROOF TOUCH | GPS: ${dist ?? '?'}m`);
      }
    } });
  };

  const stageOutcome = (loft, idx, action) => {
    const firstTime = loft.firstRoofTimes?.[idx];
    const labels = {
      cage: `Bird #${idx + 1} Inside Cage — Count 1st Roof Time (${formatTime12h(firstTime)})`,
      flew: `Bird #${idx + 1} Flew Again (1st Time ${formatTime12h(firstTime)} Locked)`,
      falcon: `Bird #${idx + 1} Falcon / Lost (VOID 0m)`,
      wrong: `Bird #${idx + 1} Wrong Landing (VOID 0m)`,
      reset: `⚠️ ADMIN RESET: Clear Bird #${idx + 1} timing & status`
    };
    setPendingAct({ ...pendingAct, [loft.id]: { key: `${action}_${idx}`, label: labels[action], run: async () => {
      const birds = [...loft.birds], firstRoof = [...(loft.firstRoofTimes || Array(totalBirds).fill(''))], status = [...(loft.birdStatuses || Array(totalBirds).fill(''))];
      if (action === 'cage') { birds[idx] = firstTime; status[idx] = 'IN_CAGE'; await saveUpdate(loft.id, { birds, birdStatuses: status }, `✅ INSIDE CAGE | Form #${loft.serialNo} Bird #${idx + 1} (${firstTime})`); }
      else if (action === 'flew') { birds[idx] = ''; status[idx] = 'FLEW_AGAIN'; await saveUpdate(loft.id, { birds, birdStatuses: status }, `🔄 FLEW AGAIN | Form #${loft.serialNo} Bird #${idx + 1} (1st Roof: ${firstTime})`); }
      else if (action === 'falcon') { birds[idx] = 'VOID'; status[idx] = 'FALCON'; await saveUpdate(loft.id, { birds, birdStatuses: status }, `🦅 FALCON/LOST | Form #${loft.serialNo} Bird #${idx + 1} voided`); }
      else if (action === 'wrong') { birds[idx] = 'VOID'; status[idx] = 'WRONG_LANDING'; await saveUpdate(loft.id, { birds, birdStatuses: status }, `🚫 WRONG LANDING | Form #${loft.serialNo} Bird #${idx + 1} voided`); }
      else if (action === 'reset') { birds[idx] = ''; firstRoof[idx] = ''; status[idx] = ''; await saveUpdate(loft.id, { birds, firstRoofTimes: firstRoof, birdStatuses: status }, `🛠️ ADMIN RESET | Form #${loft.serialNo} Bird #${idx + 1}`); }
    } } });
  };

  const btn = (bg) => ({ padding: '5px 8px', borderRadius: '6px', border: 'none', fontWeight: 800, fontSize: '11px', cursor: 'pointer', color: '#fff', background: bg });

  return (
    <div>
      {isAdmin && <div style={{ ...s.card, background: '#fef3c7', borderLeft: '4px solid #d97706', fontSize: '12px', color: '#92400e', marginBottom: '8px', fontWeight: 700 }}>🛡️ Admin Live Override Active — You can edit, lock, or reset any loft's birds.</div>}
      {assigned.map((loft) => {
        const { isToday, isCancelled } = getReleaseStatus(tournament, loft);
        if (!loft.birdsLocked) {
          return (
            <div key={loft.id}>
              {!isToday && <div style={{ ...s.card, background: '#eff6ff', borderLeft: '4px solid #1e3a8a', fontSize: '12px', color: '#1e3a8a', marginBottom: '6px' }}>👁️ <strong>Preview Mode:</strong> Flight scheduled for <strong>{getLoftDate(tournament, loft)}</strong>.</div>}
              {isToday && isCancelled && <div style={{ ...s.card, background: '#fef2f2', borderLeft: '4px solid #dc2626', fontSize: '12px', color: '#991b1b', marginBottom: '6px' }}>⚠️ <strong>Past 6:00 AM Game-Day Cutoff</strong></div>}
              <MunsifMorningLock tournament={tournament} loft={loft} count={totalBirds} onSaveUpdate={saveUpdate} isPreview={!isToday && !isAdmin} />
            </div>
          );
        }
        const { releaseTime, borderLine } = getLoftTimes(tournament, loft), act = pendingAct[loft.id];
        const dist = coords ? calcDistanceMeters(loft.lat, loft.lng, coords.lat, coords.lng) : null, inZone = isAdmin || (dist !== null && dist <= 100);
        return (
          <div key={loft.id} style={{ ...s.card, borderLeft: '4px solid #16a34a' }}>
            <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
              <div><strong>🛡️ Form #{loft.serialNo} — {loft.loftName}</strong><span style={{ marginLeft: '6px', padding: '2px 7px', borderRadius: '8px', fontSize: '10px', fontWeight: 800, background: inZone ? '#dcfce7' : '#fee2e2', color: inZone ? '#15803d' : '#dc2626' }}>{isAdmin ? '🛡️ Admin Override' : inZone ? '🟢 Green Zone' : '🔴 Outside 100m'}</span></div>
              <button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => setPendingAct({ ...pendingAct, [loft.id]: { key: 'rain', label: `🌧️ Weather Postpone — Move Form #${loft.serialNo} to tomorrow`, run: () => saveUpdate(loft.id, { rescheduledDate: getTomorrowStr(), birdsLocked: false, actualReleaseTime: '', firstRoofTimes: Array(totalBirds).fill(''), birdStatuses: Array(totalBirds).fill(''), birds: Array(totalBirds).fill(''), gpsChecks: Array(totalBirds).fill(null), totalMinutes: 0 }, `🌧️ RAIN POSTPONE | Form #${loft.serialNo}`) } })}>🌧️ Rain: Next Day</button>
            </div>
            {(loft.birds || []).map((finalTime, i) => {
              const firstTime = loft.firstRoofTimes?.[i], st = loft.birdStatuses?.[i], roofDone = Boolean(firstTime || act?.key === `roof_${i}`);
              return (
                <div key={i} style={{ padding: '7px 0', borderBottom: '1px solid #e2e8f0', fontSize: '12px' }}>
                  <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                    <span><strong>#{i + 1}</strong> {loft.pigeonList?.[i]?.breed} ({loft.pigeonList?.[i]?.ring})</span>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      <button type="button" style={btn(roofDone ? '#16a34a' : '#1e293b')} onClick={() => stageRoofTouch(loft, i)}>{firstTime ? `🟢 Roof (${formatTime12h(firstTime)})` : roofDone ? '🟢 Roof Touch' : '1. Roof Touch'}</button>
                      {firstTime && (<><button type="button" style={btn(st === 'IN_CAGE' ? '#16a34a' : '#0284c7')} onClick={() => stageOutcome(loft, i, 'cage')}>✅ Inside Cage</button><button type="button" style={btn(st === 'FLEW_AGAIN' ? '#d97706' : '#64748b')} onClick={() => stageOutcome(loft, i, 'flew')}>🔄 Flew Again</button><button type="button" style={btn(st === 'FALCON' ? '#16a34a' : '#475569')} onClick={() => stageOutcome(loft, i, 'falcon')}>🦅 Falcon</button><button type="button" style={btn(st === 'WRONG_LANDING' ? '#dc2626' : '#475569')} onClick={() => stageOutcome(loft, i, 'wrong')}>🚫 Wrong</button></>)}
                      {isAdmin && (firstTime || finalTime) && <button type="button" style={btn('#dc2626')} onClick={() => stageOutcome(loft, i, 'reset')}>↺ Reset</button>}
                    </div>
                  </div>
                </div>
              );
            })}
