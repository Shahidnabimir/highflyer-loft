function localTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getTomorrowStr(baseDateStr = '') {
  const d = baseDateStr && baseDateStr.includes('-')
    ? new Date(Number(baseDateStr.split('-')[0]), Number(baseDateStr.split('-')[1]) - 1, Number(baseDateStr.split('-')[2]))
    : new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getLoftDate(t, loft) {
  return loft?.rescheduledDate || loft?.flightDate || t.matchDate || '';
}

export function formatTime12h(timeStr) {
  if (!timeStr || !timeStr.includes(':')) return timeStr || '-';
  const [hStr, mStr] = timeStr.split(':');
  let h = Number(hStr);
  const m = String(mStr).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
}

export function getTourneyStatus(t) {
  const now = new Date();
  const todayStr = localTodayStr();
  const rangeStart = t.matchDate || '';
  const rangeEnd = t.matchEndDate || rangeStart;
  const lofts = t.lofts || [];
  const loftDates = lofts.map((l) => getLoftDate(t, l)).filter(Boolean);
  const maxDate = [rangeEnd, ...loftDates].filter(Boolean).sort().pop() || rangeStart;

  const isRegClosed = Boolean(t.regEndDate && todayStr > t.regEndDate);
  const started = Boolean(rangeStart && todayStr >= rangeStart);
  const isMatchDay = started && todayStr <= maxDate;
  let isEnded = Boolean(maxDate && todayStr > maxDate);

  if (!isEnded && todayStr === maxDate && t.endTime) {
    const [h, m] = t.endTime.split(':').map(Number);
    const endDt = new Date();
    endDt.setHours(h, m, 0, 0);
    if (now >= endDt) isEnded = true;
  }

  const matchYear = Number((maxDate || rangeStart || '').slice(0, 4)) || new Date().getFullYear();

  let badge = 'REGISTRATION OPEN';
  if (isEnded) badge = 'COMPLETED';
  else if (isMatchDay) badge = 'LIVE';
  else if (isRegClosed) badge = 'LOCKED (10D GAP)';
  return { badge, isRegClosed, isMatchDay, isEnded, matchYear };
}

const toMins = (str) => { if (!str || !str.includes(':')) return 0; const [h, m] = str.split(':').map(Number); return h * 60 + m; };
const fromMins = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

export function getLoftTimes(t, loft) {
  const schedRel = toMins(t.releaseTime);
  const actualRel = loft?.actualReleaseTime ? Math.max(schedRel, toMins(loft.actualReleaseTime)) : schedRel;
  const delay = Math.max(0, actualRel - schedRel);
  const effectiveBorder = t.borderLine ? fromMins(toMins(t.borderLine) + delay) : '';
  return { releaseTime: fromMins(actualRel), borderLine: effectiveBorder, delay };
}

export function getReleaseStatus(t, loft) {
  if (loft?.isCancelled) {
    return { deadlineStr: '', isCancelled: true, cancelReason: loft.cancelReason || 'Cancelled', isToday: false };
  }
  const activeDate = getLoftDate(t, loft);
  if (!t.releaseTime || !activeDate) return { deadlineStr: '', isCancelled: false, cancelReason: '', isToday: false };
  const deadlineMins = 6 * 60;
  const deadlineStr = formatTime12h('06:00');
  const todayStr = localTodayStr();
  const isToday = todayStr === activeDate;

  if (loft?.birdsLocked) return { deadlineStr, isCancelled: false, cancelReason: '', isToday };
  if (todayStr > activeDate) return { deadlineStr, isCancelled: true, cancelReason: 'Not Locked', isToday };
  if (isToday) {
    const now = new Date();
    if (now.getHours() * 60 + now.getMinutes() >= deadlineMins) return { deadlineStr, isCancelled: true, cancelReason: 'Cutoff Missed', isToday };
  }
  return { deadlineStr, isCancelled: false, cancelReason: '', isToday };
}

export function calcBirdMinutes(releaseTime, borderLine, endTime, landTime) {
  if (!landTime || landTime === 'VOID' || !landTime.includes(':')) return 0;
  const rel = toMins(releaseTime), border = borderLine ? toMins(borderLine) : rel, end = endTime ? toMins(endTime) : 1440, land = toMins(landTime);
  if (land < border || land > end) return 0;
  return Math.max(0, land - rel);
}

export function calcBestBirdsTotal(birds = [], releaseTime, borderLine, endTime, countedBirds) {
  const safeBirds = Array.isArray(birds) ? birds : [];
  const totalCount = safeBirds.length || 7;
  const maxCounted = Math.min(Math.max(1, Number(countedBirds) || totalCount), totalCount);

  const perBird = safeBirds.map((time, index) => ({
    index,
    time,
    minutes: calcBirdMinutes(releaseTime, borderLine, endTime, time),
  }));

  const sortedValid = [...perBird]
    .filter((b) => b.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);

  const countedSet = new Set(sortedValid.slice(0, maxCounted).map((b) => b.index));
  const totalMinutes = perBird.reduce((sum, b) => (countedSet.has(b.index) ? sum + b.minutes : sum), 0);

  return { totalMinutes, countedSet, validCount: sortedValid.length, maxCounted, totalCount };
}

export function formatHrsMins(mins) {
  return `${Math.floor((mins || 0) / 60)}h ${(mins || 0) % 60}m`;
}

export function calcDistanceMeters(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const toRad = (d) => (Number(d) * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function getChampion(lofts = []) {
  const active = lofts.filter((l) => l.birdsLocked && (l.totalMinutes || 0) > 0);
  if (!active.length) return null;
  return [...active].sort((a, b) => b.totalMinutes - a.totalMinutes)[0];
}


export function getBahadurPigeon(t) {
  const lofts = t?.lofts || [];
  if (!lofts.length) return null;

  const loftDates = lofts.map((l) => getLoftDate(t, l)).filter(Boolean).sort();
  const firstDay = loftDates[0] || t.matchDate || '';

  let firstBahadur = null, lastBahadur = null;
  lofts.forEach((l) => {
    if (getReleaseStatus(t, l).isCancelled) return;
    const isDayOneLoft = !firstDay || getLoftDate(t, l) === firstDay;
    const { releaseTime, borderLine } = getLoftTimes(t, l);
    const relMins = toMins(releaseTime);
    const endMins = t.endTime ? toMins(t.endTime) : 1440;
    let loftFirstRoof = null;

    const slotCount = Math.max((l.birds || []).length, (l.firstRoofTimes || []).length);
    for (let idx = 0; idx < slotCount; idx++) {
      const p = l.pigeonList?.[idx] || {};
      const finalTime = l.birds?.[idx];
      const validMins = calcBirdMinutes(releaseTime, borderLine, t.endTime, finalTime);
      if (validMins > 0 && (!lastBahadur || validMins > lastBahadur.mins)) {
        lastBahadur = {
          birdName: p.breed || `Bird #${idx + 1}`,
          ring: p.ring || '',
          birdNo: idx + 1,
          loftName: l.loftName,
          district: l.district || '',
          landTime: finalTime,
          mins: validMins,
        };
      }

      if (isDayOneLoft) {
        const roofTime = l.firstRoofTimes?.[idx] || (finalTime !== 'VOID' ? finalTime : '');
        if (roofTime && roofTime.includes(':')) {
          const roofMins = toMins(roofTime);
          if (roofMins >= relMins && roofMins <= endMins) {
            const rawMins = Math.max(0, roofMins - relMins);
            if (!loftFirstRoof || rawMins < loftFirstRoof.mins) {
              loftFirstRoof = {
                birdName: p.breed || `Bird #${idx + 1}`,
                ring: p.ring || '',
                birdNo: idx + 1,
                loftName: l.loftName,
                district: l.district || '',
                landTime: roofTime,
                mins: rawMins,
              };
            }
          }
        }
      }
    }

    if (isDayOneLoft && loftFirstRoof && (!firstBahadur || loftFirstRoof.mins > firstBahadur.mins)) {
      firstBahadur = loftFirstRoof;
    }
  });

  return firstBahadur || lastBahadur ? { firstBahadur, lastBahadur } : null;
}

export function getDoubleStampWinner(t) {
  const lofts = t?.lofts || [];
  const feePerLoft = Number(t?.doubleStampFee) || 0;
  const entries = [];

  lofts.forEach((l) => {
    if (getReleaseStatus(t, l).isCancelled) return;
    if (l.doubleStampIdx === null || l.doubleStampIdx === undefined || l.doubleStampIdx === '') return;

    const idx = Number(l.doubleStampIdx);
    const p = l.pigeonList?.[idx] || {};
    const finalTime = l.birds?.[idx] || '';
    const { releaseTime, borderLine } = getLoftTimes(t, l);
    const validMins = calcBirdMinutes(releaseTime, borderLine, t.endTime, finalTime);

    entries.push({
      loftId: l.id,
      serialNo: l.serialNo || '',
      loftName: l.loftName,
      district: l.district || '',
      birdNo: idx + 1,
      birdName: p.breed || `Bird #${idx + 1}`,
      ring: p.ring || '',
      landTime: finalTime,
      mins: validMins,
      isFlying: Boolean(l.birdsLocked && !finalTime),
    });
  });

  const validLanded = entries
    .filter((e) => e.mins > 0)
    .sort((a, b) => b.mins - a.mins);

  const stillFlying = entries.filter((e) => e.isFlying);
  const prizePool = Number(t?.doubleStampPrize) || entries.length * feePerLoft;

  if (!entries.length && prizePool <= 0) return null;

  return {
    entries,
    validLanded,
    stillFlying,
    winner: validLanded[0] || null,
    prizePool,
  };
}
