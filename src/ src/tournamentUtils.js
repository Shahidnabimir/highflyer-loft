 export function getLocalToday() {
  return new Date().toLocaleDateString("en-CA");
}

export function formatDuration(ms) {
  if (!ms || ms <= 0) return "0h 00m";
  const totalMins = Math.floor(ms / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hrs}h ${String(mins).padStart(2, "0")}m`;
}

export function formatClock(ms) {
  if (!ms) return "--:--";
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function combineDateAndTime(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const d = new Date(`${dateStr}T${timeStr}:00`);
  return isNaN(d.getTime()) ? null : d.getTime();
}

export function getGpsLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: Number(pos.coords.latitude.toFixed(5)), lng: Number(pos.coords.longitude.toFixed(5)) }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 5000 }
    );
  });
}

export function getDistanceMeters(gps1, gps2) {
  if (!gps1 || !gps2) return 0;
  const R = 6371000;
  const dLat = ((gps2.lat - gps1.lat) * Math.PI) / 180;
  const dLng = ((gps2.lng - gps1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((gps1.lat * Math.PI) / 180) * Math.cos((gps2.lat * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function calculateLoftScore(loft) {
  if (!loft.releaseMs) return { totalMs: 0, countedBirds: 0, arrivedBirds: 0 };
  let totalMs = 0;
  let countedBirds = 0;
  let arrivedBirds = 0;
  (loft.birds || []).forEach((b) => {
    if (b.landedMs) arrivedBirds += 1;
    if (b.status === "counted" && b.landedMs && b.landedMs > loft.releaseMs) {
      totalMs += b.landedMs - loft.releaseMs;
      countedBirds += 1;
    }
  });
  return { totalMs, countedBirds, arrivedBirds };
}

export function getRankedLofts(tourney) {
  if (!tourney) return [];
  return [...(tourney.lofts || [])]
    .map((l) => ({ ...l, ...calculateLoftScore(l) }))
    .sort((a, b) => b.totalMs - a.totalMs);
}

export function getTournamentPhase(t, todayStr) {
  if (!t) return "upcoming";
  if (t.status === "completed" || (t.date && t.date < todayStr)) return "ended";
  if (t.date === todayStr) return "live";
  if (t.registrationEndDate && todayStr <= t.registrationEndDate) return "reg_open";
  return "upcoming";
}
