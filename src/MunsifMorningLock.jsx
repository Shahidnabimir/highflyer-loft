import React, { useState } from 'react';
import { s } from './styles.js';
import { getLoftDate, getTomorrowStr } from './tournamentUtils.js';
import ConfirmActionBox from './ConfirmActionBox.jsx';

export default function MunsifMorningLock({ tournament, loft, count, onSaveUpdate }) {
  const [list, setList] = useState(loft.pigeonList || Array.from({ length: count }, () => ({ breed: '', ring: '' })));
  const [pendingAction, setPendingAction] = useState(null);
  const flightDate = getLoftDate(tournament, loft);
  const isAfter6AM = Boolean(flightDate && new Date() >= new Date(`${flightDate}T06:00:00`));

  const stageLockBirds = () => {
    if (flightDate && new Date() >= new Date(`${flightDate}T06:00:00`)) return alert('6:00 AM window expired. Loft is eliminated.');
    if (list.some((p) => !p.breed?.trim() || !p.ring?.trim())) return alert('Fill Breed & Ring/Mohar for all birds first.');
    setPendingAction({
      label: `Lock ${count} Birds & Start Udaan for Form #${loft.serialNo}`,
      run: async () => {
        const now = new Date(), min = Math.pow(10, count - 1);
        const birdOtp = String(Math.floor(min + Math.random() * 9 * min));
        const actualReleaseTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        await onSaveUpdate(loft.id, { pigeonList: list, birdsLocked: true, birdOtp, actualReleaseTime }, `UDAAN LOCKED (${actualReleaseTime}) | Form #${loft.serialNo} (${loft.loftName}) released by Munsif ${loft.munsif}`);
      }
    });
  };

  const stageRainPostpone = () => {
    const nextDate = getTomorrowStr();
    setPendingAction({
      label: `🌧️ Weather Postpone — Move Form #${loft.serialNo} to tomorrow (${nextDate})`,
      run: async () => onSaveUpdate(loft.id, { rescheduledDate: nextDate, birdsLocked: false, birdOtp: '', actualReleaseTime: '', pendingRoof: Array(count).fill(''), birds: Array(count).fill(''), gpsChecks: Array(count).fill(null), totalMinutes: 0 }, `🌧️ RAIN POSTPONE | Form #${loft.serialNo} moved to ${nextDate} by Munsif ${loft.munsif}`)
    });
  };

  if (isAfter6AM) return <div style={{ ...s.card, borderLeft: '4px solid #dc2626', color: '#991b1b', fontWeight: 'bold', fontSize: '12px' }}>❌ LOFT ELIMINATED & OUT OF GAME — Form #{loft.serialNo} ({loft.loftName}) missed the 6:00 AM deadline.</div>;

  return (
    <div style={{ ...s.card, borderLeft: '4px solid #16a34a' }}>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🛡️ Munsif Duty: Form #{loft.serialNo} — {loft.loftName}</strong>
        <button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={stageRainPostpone}>🌧️ Rain: Next Day</button>
      </div>
      <div style={{ fontSize: '12px', color: '#b45309', fontWeight: 'bold', margin: '6px 0' }}>⏱️ Weather Buffer Active: Release & Lock before 6:00 AM</div>
      {list.map((p, i) => (
        <div key={i} style={{ ...s.row, marginBottom: '4px' }}>
          <span>#{i + 1}</span>
          <input style={s.input} placeholder="Breed / Color *" value={p.breed} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], breed: e.target.value }; setList(n); }} />
          <input style={s.input} placeholder="Ring / Mohar *" value={p.ring} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], ring: e.target.value }; setList(n); }} />
        </div>
      ))}
      <button type="button" style={s.greenBtn} onClick={stageLockBirds}>🔒 Lock Birds & Get Single {count}-Digit OTP</button>
      <ConfirmActionBox pending={pendingAction} onCancel={() => setPendingAction(null)} onConfirm={async () => { await pendingAction.run(); setPendingAction(null); }} />
    </div>
  );
}
