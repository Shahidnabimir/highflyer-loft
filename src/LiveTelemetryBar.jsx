import { useState, useEffect } from 'react';
import {
  getTourneyStatus,
  getReleaseStatus,
  getLoftTimes,
  calcBirdMinutes,
  calcBestBirdsTotal,
} from './tournamentUtils.js';

const toSortableMinutes = (t) => {
  if (!t || typeof t !== 'string' || !t.includes(':')) return -1;
  const [hh, mm] = t.split(':').map(Number);
  return Number.isNaN(hh) || Number.isNaN(mm) ? -1 : hh * 60 + mm;
};

export function useLiveTelemetry(tournament) {
  const [sky, setSky] = useState(null);

  const safeT = tournament || {};
  const loftsList = Array.isArray(safeT.lofts) ? safeT.lofts : [];
  const totalBirds = Number(safeT.totalBirds || safeT.birdsCount) || 7;
  const countedBirds = Math.min(Number(safeT.countedBirds) || totalBirds, totalBirds);
  const { isEnded, isMatchDay } = getTourneyStatus(safeT);

  const sorted = loftsList
    .map((l) => {
      const { releaseTime, borderLine } = getLoftTimes(safeT, l);
      const { totalMinutes, countedSet } = calcBestBirdsTotal(
        l.birds || [], releaseTime, borderLine, safeT.endTime, countedBirds
      );
      return { ...l, liveTotal: totalMinutes, countedSet };
    })
    .sort((a, b) => {
      const aOut = getReleaseStatus(safeT, a).isCancelled ? 1 : 0;
      const bOut = getReleaseStatus(safeT, b).isCancelled ? 1 : 0;
      return aOut !== bOut ? aOut - bOut : b.liveTotal - a.liveTotal;
    });

  const activeLofts = sorted.filter((l) => {
    const st = getReleaseStatus(safeT, l);
    return !st.isCancelled && !(l.rescheduledDate && !l.birdsLocked);
  });

  const endStr = safeT.matchEndDate || safeT.matchDate || '';
  const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const isMultiDayOngoing = Boolean(endStr && todayStr < endStr);
  const isRainCancelled = Boolean(safeT.rainCancelled);

  const allLoftsCompleted =
    !isMultiDayOngoing &&
    activeLofts.length > 0 &&
    activeLofts.every((l) => Boolean(l.birdsLocked));
  const isFinalCompleted = Boolean(isEnded || allLoftsCompleted);
  const showLiveTelemetry = Boolean(isMatchDay && !isFinalCompleted && !isRainCancelled);

  useEffect(() => {
    if (!showLiveTelemetry) return undefined;
    let mounted = true;
    const loadSky = async () => {
      try {
        const res = await fetch(
          'https://open-meteo.com'
        );
        const json = await res.json();
        if (mounted && json?.current) setSky(json.current);
      } catch (_) {}
    };
    loadSky();
    const timer = setInterval(loadSky, 15 * 60 * 1000);
    return () => { mounted = false; clearInterval(timer); };
  }, [showLiveTelemetry]);

  let birdsReleased = 0;
  let birdsInAir = 0;
  const recentArrivals = [];

  if (showLiveTelemetry) {
    activeLofts.forEach((loft) => {
      const { releaseTime, borderLine } = getLoftTimes(safeT, loft);
      for (let i = 0; i < totalBirds; i += 1) {
        birdsReleased += 1;
        const landTime = loft.birds?.[i];
        const roofTime = loft.firstRoofTimes?.[i];
        const status = loft.birdStatuses?.[i];
        if (!landTime && !['FALCON', 'WRONG_LANDING'].includes(status)) birdsInAir += 1;

        const ts = landTime && landTime !== 'VOID' ? landTime : roofTime;
        if (ts && !['FALCON', 'WRONG_LANDING'].includes(status)) {
          recentArrivals.push({
            id: `${loft.id}-${i}`,
            loftName: loft.loftName,
            birdNo: i + 1,
            rawTime: ts,
            sortMins: toSortableMinutes(ts),
            isConfirmed: Boolean(landTime && landTime !== 'VOID'),
            isFlewAgain: status === 'FLEW_AGAIN',
            mins: calcBirdMinutes(releaseTime, borderLine, safeT.endTime, ts),
          });
        }
      }
    });
    recentArrivals.sort((a, b) => b.sortMins - a.sortMins);
  }

  return {
    sorted, totalBirds, countedBirds, isMatchDay, isFinalCompleted,
    isRainCancelled, showLiveTelemetry, sky, birdsReleased, birdsInAir, recentArrivals,
  };
}
