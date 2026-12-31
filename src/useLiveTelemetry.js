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

const describeSky = (code) => {
  if (code === 0) return '☀️ Clear';
  if ([1, 2, 3].includes(code)) return '⛅ Partly Cloudy';
  if ([45, 48].includes(code)) return '🌫️ Fog';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return '🌧️ Rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️ Snow';
  if ([95, 96, 99].includes(code)) return '⛈️ Storm';
  return '🌤️ Fair';
};

export function useLiveTelemetry(tournament) {
  const [loftWeather, setLoftWeather] = useState({});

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

  // Build coordinate query list from each loft's saved GPS (fallback to Tral)
  const coordEntries = sorted.map((l) => {
    const lat = Number(l.lat ?? l.latitude ?? l.gpsLat ?? 33.9315);
    const lng = Number(l.lng ?? l.longitude ?? l.gpsLng ?? 75.1118);
    return {
      id: l.id,
      lat: Number.isFinite(lat) && lat !== 0 ? lat : 33.9315,
      lng: Number.isFinite(lng) && lng !== 0 ? lng : 75.1118,
    };
  });
  const coordKey = coordEntries.map((c) => `${c.lat},${c.lng}`).join('|');

  useEffect(() => {
    if (!showLiveTelemetry || coordEntries.length === 0) return undefined;
    let mounted = true;

    const loadAllLoftSkies = async () => {
      try {
        const lats = coordEntries.map((c) => c.lat).join(',');
        const lngs = coordEntries.map((c) => c.lng).join(',');
        const base = 'https://open-meteo.com';
        const params = `?latitude=${lats}&longitude=${lngs}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=Asia%2FKolkata`;
        const res = await fetch(base + params);
        if (!res.ok) return;
        const json = await res.json();
        const items = Array.isArray(json) ? json : [json];

        const map = {};
        coordEntries.forEach((c, idx) => {
          const cur = items[idx]?.current;
          if (cur) {
            map[c.id] = {
              temp: Math.round(cur.temperature_2m),
              wind: Math.round(cur.wind_speed_10m),
              humidity: cur.relative_humidity_2m,
              condition: describeSky(cur.weather_code),
            };
          }
        });
        if (mounted) setLoftWeather(map);
      } catch (_) {}
    };

    loadAllLoftSkies();
    const timer = setInterval(loadAllLoftSkies, 15 * 60 * 1000);
    return () => { mounted = false; clearInterval(timer); };
  }, [showLiveTelemetry, coordKey]);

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
    isRainCancelled, showLiveTelemetry, loftWeather, birdsReleased, birdsInAir, recentArrivals,
  };
}
