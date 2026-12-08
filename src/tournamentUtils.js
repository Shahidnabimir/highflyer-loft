function localTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getTomorrowStr() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getTourneyStatus(t) {
  const now = new Date();
  const todayStr = localTodayStr();
  const hasRainToday = (t.lofts || []).some((l) => l.rescheduledDate === todayStr);
  const hasFutureRain = (t.lofts || []).some((l) => l.rescheduledDate && l.rescheduledDate > todayStr);
  const isRegClosed = Boolean(t.regEndDate && todayStr > t.regEndDate);
  const isMatchDay = Boolean((t.matchDate && todayStr === t.matchDate) || hasRainToday);
  const isPastMatch = Boolean(t.matchDate && todayStr > t.matchDate && !hasRainToday && !hasFutureRain);
  let isEnded = isPastMatch;
  if (isMatchDay && t.endTime) {
    const [h, m] = t.endTime.split(':').map(Number);
    const endDt = new Date();
    endDt.setHours(h, m, 0, 0);
    if (now >= endDt && !hasFutureRain) isEnded = true;
  }
  let badge = 'REGISTRATION OPEN';
  if (isEnded) badge = 'COMPLETED';
  else if (isMatchDay) badge = 'LIVE';
  else if (isRegClosed) badge = 'LOCKED / UPCOMING';
  return { badge, isRegClosed, isMatchDay, isEnded };
}

export function getReleaseStatus(t, loft) {
  const activeDate = loft?.rescheduledDate || t.matchDate;
  if (!t.releaseTime || !activeDate) return { deadlineStr: '', isCancelled: false };
  const [h, m] = t.releaseTime.split(':').map(Number);
  const totalDeadlineMins = h * 60 + m + 7;
  const dh = String(Math.floor(totalDeadlineMins / 60) % 24).padStart(2, '0');
  const dm = String(totalDeadlineMins % 60).padStart(2, '0');
  const deadlineStr = `${dh}:${dm}`;

  if (loft?.birdsLocked) return { deadlineStr, isCancelled: false };
  const todayStr = localTodayStr();
  if (todayStr > activeDate) return { deadlineStr, isCancelled: true };
  if (todayStr === activeDate) {
    const now = new Date();
    if (now.getHours() * 60 + now.getMinutes() > totalDeadlineMins) return { deadlineStr, isCancelled: true };
  }
  return { deadlineStr, isCancelled: false };
}

export function calcBirdMinutes(releaseTime, borderLine, endTime, landTime) {
  if (!landTime) return 0;
  const toMins = (str) => { const [h, m] = str.split(':').map(Number); return h * 60 + m; };
  const rel = toMins(releaseTime), border = borderLine ? toMins(borderLine) : rel, end = endTime ? toMins(endTime) : 1440, land = toMins(landTime);
  if (land < border || land > end) return 0;
  return Math.max(0, land - rel);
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
