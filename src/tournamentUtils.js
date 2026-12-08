export function getTourneyStatus(t) {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const isRegClosed = todayStr > t.regEndDate;
  const isMatchDay = todayStr === t.matchDate;
  const isPastMatch = todayStr > t.matchDate;

  let isEnded = isPastMatch;
  if (isMatchDay && t.endTime) {
    const [h, m] = t.endTime.split(':').map(Number);
    const endDt = new Date();
    endDt.setHours(h, m, 0, 0);
    if (now >= endDt) isEnded = true;
  }

  let badge = 'REGISTRATION OPEN';
  if (isEnded) badge = 'COMPLETED';
  else if (isMatchDay) badge = 'LIVE';
  else if (isRegClosed) badge = 'LOCKED / UPCOMING';

  return { badge, isRegClosed, isMatchDay, isEnded };
}

export function calcBirdMinutes(releaseTime, borderLine, endTime, landTime) {
  if (!landTime) return 0;
  const toMins = (str) => {
    const [h, m] = str.split(':').map(Number);
    return h * 60 + m;
  };
  const rel = toMins(releaseTime);
  const border = borderLine ? toMins(borderLine) : rel;
  const end = endTime ? toMins(endTime) : 1440;
  const land = toMins(landTime);
  if (land < border || land > end) return 0;
  return Math.max(0, land - rel);
}

export function getChampion(lofts = []) {
  if (!lofts.length) return null;
  const ranked = [...lofts].sort((a, b) => (b.totalMinutes || 0) - (a.totalMinutes || 0));
  return ranked[0]?.totalMinutes > 0 ? ranked[0] : null;
}
