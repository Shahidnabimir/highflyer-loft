import React, { useState } from 'react';
import { s } from './styles.js';
import { getReleaseStatus, getTomorrowStr } from './tournamentUtils.js';

export default function MunsifMorningLock({ tournament, loft, count, onSaveUpdate }) {
  const [list, setList] = useState(loft.pigeonList || Array.from({ length: count }, () => ({ breed: '', ring: '' })));
  const { deadlineStr, isCancelled } = getReleaseStatus(tournament, loft);

  const lockBirds = async () => {
    if (getReleaseStatus(tournament, loft).isCancelled) return alert('7-minute release window expired. Loft is cancelled.');
    if (list.some((p) => !p.breed?.trim() || !p.ring?.trim())) return alert('Fill Breed & Ring/Mohar for all birds first.');
    const min = Math.pow(10, count - 1);
    const birdOtp = String(Math.floor(min + Math.random() * 9 * min));
    await onSaveUpdate(loft.id, { pigeonList: list, birdsLocked: true, birdOtp }, `UDAAN LOCKED | Form #${loft.serialNo} (${loft.loftName}) released within 7m limit by Munsif ${loft.munsif}`);
  };

  const postponeRain = async () => {
    const nextDate = getTomorrowStr();
    if (!window.confirm(`🌧️ Reject today's flight due to rain/clouds and move Form #${loft.serialNo} to tomorrow (${nextDate})?`)) return;
    await onSaveUpdate(loft.id, { rescheduledDate: nextDate, birdsLocked: false, birdOtp: '', pendingRoof: Array(count).fill(''), birds: Array(count).fill(''), gpsChecks: Array(count).fill(null), totalMinutes: 0 }, `🌧️ RAIN POSTPONE | Form #${loft.serialNo} moved to ${nextDate} by Munsif ${loft.munsif}`);
  };

  if (isCancelled) {
    return (
      <div style={{ ...s.card, borderLeft: '4px solid #dc2626', color: '#991b1b', fontWeight: 'bold', fontSize: '12px' }}>
        ❌ LOFT CANCELLED & OUT OF GAME — Form #{loft.serialNo} ({loft.loftName}) missed the 7-min Udaan deadline ({deadlineStr}).
      </div>
    );
  }

  return (
    <div style={{ ...s.card, borderLeft: '4px solid #16a34a' }}>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🛡️ Munsif Duty: Form #{loft.serialNo} — {loft.loftName}</strong>
        <button style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={postponeRain}>🌧️ Rain: Next Day</button>
      </div>
      <div style={{ fontSize: '12px', color: '#b45309', fontWeight: 'bold', margin: '6px 0' }}>⏱️ Release & Lock before {deadlineStr} (7-min limit)</div>
      {list.map((p, i) => (
        <div key={i} style={{ ...s.row, marginBottom: '4px' }}>
          <span>#{i + 1}</span>
          <input style={s.input} placeholder="Breed / Color *" value={p.breed} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], breed: e.target.value }; setList(n); }} />
          <input style={s.input} placeholder="Ring / Mohar *" value={p.ring} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], ring: e.target.value }; setList(n); }} />
        </div>
      ))}
      <button style={s.greenBtn} onClick={lockBirds}>🔒 Lock Birds & Get Single {count}-Digit OTP</button>
    </div>
  );
}
