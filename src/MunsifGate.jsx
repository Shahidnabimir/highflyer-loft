import React, { useState, useEffect } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getLoftTimes, calcBestBirdsTotal, calcDistanceMeters, formatTime12h } from './tournamentUtils.js';
import MunsifLoftCard from './MunsifLoftCard.jsx';

const ADMIN_EMAIL = 'zoho5780@gmail.com';

export default function MunsifGate({ tournament, user }) {
  const db = getFirestore();
  const authUser = user || getAuth().currentUser;
  const myEmail = (authUser?.email || '').trim().toLowerCase();
  const myUid = (authUser?.uid || '').trim().toLowerCase();
  const isAdmin = myEmail === ADMIN_EMAIL;
  const totalBirds = Number(tournament.totalBirds || tournament.birdsCount) || 7;
  const countedBirds = Math.min(Number(tournament.countedBirds) || totalBirds, totalBirds);
  const [coords, setCoords] = useState(null);
  const [pendingAct, setPendingAct] = useState({});
  const [manualTime, setManualTime] = useState({});
  const { isEnded } = getTourneyStatus(tournament);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition((p) => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }), () => {}, { enableHighAccuracy: true, timeout: 8000 });
  }, []);

  if (!isAdmin && (isEnded || (!myEmail && !myUid))) return null;
  const assigned = isAdmin ? (tournament.lofts || []) : (tournament.lofts || []).filter((l) => [myEmail, myUid].includes((l.munsifId || '').trim().toLowerCase()));
  if (!assigned.length) return null;

  const saveUpdate = async (loftId, patch, logText) => {
    const updated = tournament.lofts.map((l) => {
      if (l.id !== loftId) return l;
      const next = { ...l, ...patch };
      const { releaseTime, borderLine } = getLoftTimes(tournament, next);
      next.totalMinutes = calcBestBirdsTotal(next.birds || [], releaseTime, borderLine, tournament.endTime, countedBirds).totalMinutes;
      return next;
    });
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), logText] });
  };

  const stageRoofTouch = (loft, idx) => {
    if (loft.firstRoofTimes?.[idx]) return;
    const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dist = coords ? calcDistanceMeters(loft.lat, loft.lng, coords.lat, coords.lng) : null;
    setPendingAct((p) => ({ ...p, [loft.id]: { key: `roof_${idx}`, label: `Bird #${idx + 1} First Roof Touch (${formatTime12h(hhmm)})`, run: async () => {
      const firstRoof = [...(loft.firstRoofTimes || Array(totalBirds).fill(''))], gpsChecks = [...(loft.gpsChecks || Array(totalBirds).fill(null))], status = [...(loft.birdStatuses || Array(totalBirds).fill(''))];
      firstRoof[idx] = hhmm; status[idx] = 'ON_ROOF';
      gpsChecks[idx] = { ok: dist !== null && dist <= 100, dist, lat: coords?.lat || null, lng: coords?.lng || null };
      await saveUpdate(loft.id, { firstRoofTimes: firstRoof, birdStatuses: status, gpsChecks }, `${hhmm} | Form #${loft.serialNo} Bird #${idx + 1} 1ST ROOF TOUCH | GPS: ${dist ?? '?'}m`);
    } } }));
  };

  const stageOutcome = (loft, idx, action, customTime = '') => {
    const firstTime = loft.firstRoofTimes?.[idx];
    const labels = {
      cage: `Bird #${idx + 1} Inside Cage — Count (${formatTime12h(firstTime)})`,
      flew: `Bird #${idx + 1} Flew Again (1st Time ${formatTime12h(firstTime)} Locked)`,
      falcon: `Bird #${idx + 1} Falcon / Lost (VOID 0m)`,
      wrong: `Bird #${idx + 1} Wrong Landing (VOID 0m)`,
      reset: `⚠️ ADMIN RESET: Clear Bird #${idx + 1} timing & status`,
      manual: `🛠️ ADMIN SET: Bird #${idx + 1} Landing = ${formatTime12h(customTime)}`
    };
    setPendingAct((p) => ({ ...p, [loft.id]: { key: `${action}_${idx}`, label: labels[action], run: async () => {
      const birds = [...loft.birds], firstRoof = [...(loft.firstRoofTimes || Array(totalBirds).fill(''))], status = [...(loft.birdStatuses || Array(totalBirds).fill(''))];
      if (action === 'cage') { birds[idx] = firstTime; status[idx] = 'IN_CAGE'; await saveUpdate(loft.id, { birds, birdStatuses: status }, `✅ INSIDE CAGE | Form #${loft.serialNo} Bird #${idx + 1} (${firstTime})`); }
      else if (action === 'flew') { birds[idx] = ''; status[idx] = 'FLEW_AGAIN'; await saveUpdate(loft.id, { birds, birdStatuses: status }, `🔄 FLEW AGAIN | Form #${loft.serialNo} Bird #${idx + 1} (1st Roof: ${firstTime})`); }
      else if (action === 'falcon') { birds[idx] = 'VOID'; status[idx] = 'FALCON'; await saveUpdate(loft.id, { birds, birdStatuses: status }, `🦅 FALCON/LOST | Form #${loft.serialNo} Bird #${idx + 1} voided`); }
      else if (action === 'wrong') { birds[idx] = 'VOID'; status[idx] = 'WRONG_LANDING'; await saveUpdate(loft.id, { birds, birdStatuses: status }, `🚫 WRONG LANDING | Form #${loft.serialNo} Bird #${idx + 1} voided`); }
      else if (action === 'reset') { birds[idx] = ''; firstRoof[idx] = ''; status[idx] = ''; await saveUpdate(loft.id, { birds, firstRoofTimes: firstRoof, birdStatuses: status }, `🛠️ ADMIN RESET | Form #${loft.serialNo} Bird #${idx + 1}`); }
      else if (action === 'manual' && customTime) { birds[idx] = customTime; firstRoof[idx] = customTime; status[idx] = 'IN_CAGE'; await saveUpdate(loft.id, { birds, firstRoofTimes: firstRoof, birdStatuses: status }, `🛠️ ADMIN TIME SET | Form #${loft.serialNo} Bird #${idx + 1} (${customTime})`); }
    } } }));
  };

  return (
    <div>
      {isAdmin && <div style={{ ...s.card, background: '#fef3c7', borderLeft: '4px solid #d97706', fontSize: '12px', color: '#92400e', marginBottom: '8px', fontWeight: 700 }}>🛡️ Admin Live Override Active — Edit, reset, or set exact times for any loft.</div>}
      {assigned.map((loft) => (
        <MunsifLoftCard key={loft.id} loft={loft} tournament={tournament} isAdmin={isAdmin} coords={coords} totalBirds={totalBirds} countedBirds={countedBirds} act={pendingAct[loft.id]} setPendingAct={setPendingAct} manualTime={manualTime} setManualTime={setManualTime} saveUpdate={saveUpdate} stageRoofTouch={stageRoofTouch} stageOutcome={stageOutcome} />
      ))}
    </div>
  );
}
