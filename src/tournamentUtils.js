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

export function getChampion(lofts = []) {
  if (!lofts.length) return null;
  const ranked = [...lofts].sort((a, b) => (b.totalMinutes || 0) - (a.totalMinutes || 0));
  return ranked[0]?.totalMinutes > 0 ? ranked[0] : null;
}
