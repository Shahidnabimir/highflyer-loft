export function calcFlightMins(start, land) {
  if (!start || !land) return 0;
  const [sh, sm] = String(start).split(':').map(Number);
  const [lh, lm] = String(land).split(':').map(Number);
  let diff = lh * 60 + lm - (sh * 60 + sm);
  if (diff < 0) diff += 24 * 60;
  return isNaN(diff) ? 0 : diff;
}

export function formatHrsMins(totalMins) {
  if (!totalMins || totalMins <= 0) return '0h 0m';
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h}h ${m}m`;
}

export function buildPigeonStats(logs = []) {
  const map = {};
  logs.forEach((l) => {
    if (!l || !l.landTime) return;
    const rawName = String(l.pigeonName || 'Unnamed Pigeon').trim();
    const key = rawName.toLowerCase();
    if (!map[key]) {
      map[key] = { name: rawName, totalMins: 0, flights: [] };
    }
    map[key].totalMins += Number(l.totalMinutes) || 0;
    map[key].flights.push(l);
  });

  return Object.values(map)
    .map((p) => ({
      ...p,
      flights: p.flights.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    }))
    .sort((a, b) => b.totalMins - a.totalMins);
}
