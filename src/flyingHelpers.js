export function calcFlightMins(start, land) {
  if (!start || !land) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [lh, lm] = land.split(':').map(Number);
  let diff = lh * 60 + lm - (sh * 60 + sm);
  if (diff < 0) diff += 24 * 60;
  return diff;
}

export function formatHrsMins(totalMins) {
  if (!totalMins || totalMins <= 0) return '0h 0m';
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h}h ${m}m`;
}

// Groups all completed flights by pigeon and ranks #1 highest hours at top
export function buildPigeonStats(logs) {
  const map = {};
  logs.forEach((l) => {
    if (!l.landTime) return;
    const key = l.pigeonName.trim().toLowerCase();
    if (!map[key]) {
      map[key] = { name: l.pigeonName, totalMins: 0, flights: [] };
    }
    map[key].totalMins += l.totalMinutes || 0;
    map[key].flights.push(l);
  });

  return Object.values(map)
    .map((p) => ({
      ...p,
      flights: p.flights.sort((a, b) =>
        (b.date || '').localeCompare(a.date || '')
      ),
    }))
    .sort((a, b) => b.totalMins - a.totalMins);
}
