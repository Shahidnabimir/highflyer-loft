import React, { useState } from 'react';
import { s } from './styles.js';
import { getLoftDate, getLoftTimes, getTomorrowStr, formatTime12h } from './tournamentUtils.js';
import ConfirmActionBox from './ConfirmActionBox.jsx';

export default function MunsifMorningLock({ tournament, loft, count, onSaveUpdate, isPreview = false }) {
  const [list, setList] = useState(loft.pigeonList || Array.from({ length: count }, () => ({ breed: '', ring: '' })));
  const [pendingAction, setPendingAction] = useState(null);
  const flightDate = getLoftDate(tournament, loft);

  const now = new Date();
  const hhmmNow = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const isAfter6AM = Boolean(!isPreview && flightDate && now >= new Date(`${flightDate}T06:00:00`));
  const { borderLine: shiftedBorder, delay } = getLoftTimes(tournament, { ...loft, actualReleaseTime: hhmmNow });

  const stageLockBirds = () => {
    if (isPreview) return alert(`Preview Mode: You can lock birds on game day (${flightDate}) before 6:00 AM.`);
    if (isAfter6AM) return alert('6:00 AM morning release window has expired. Loft is eliminated.');
    if (list.some((p) => !p.breed?.trim() || !p.ring?.trim())) return alert('Fill Breed & Ring/Mohar for all birds first.');
    setPendingAction({
      label: `Lock ${count} Birds at ${formatTime12h(hhmmNow)}${delay > 0 ? ` (Border → ${formatTime12h(shiftedBorder)})` : ''}`,
      run: async () => {
        const min = Math.pow(10, count - 1), birdOtp = String(Math.floor(min + Math.random() * 9 * min));
        await onSaveUpdate(loft.id, { pigeonList: list, birdsLocked: true, birdOtp, actualReleaseTime: hhmmNow }, `UDAAN LOCKED (${hhmmNow}) | Form #${loft.serialNo} (${loft.loftName}) released by Munsif ${loft.munsif}`);
      }
    });
  };

  const stageRainPostpone = () => {
    if (isPreview) return alert(`Preview Mode: Weather postpone is active on game day (${flightDate}).`);
    const nextDate = getTomorrowStr();
    setPendingAction({
      label: `🌧️ Weather Postpone — Move Form #${loft.serialNo} to tomorrow (${nextDate})`,
      run: async () => onSaveUpdate(loft.id, { rescheduledDate: nextDate, birdsLocked: false, birdOtp: '', actualReleaseTime: '', pendingRoof: Array(count).fill(''), birds: Array(count).fill(''), gpsChecks: Array(count).fill(null), totalMinutes: 0 }, `🌧️ RAIN POSTPONE | Form #${loft.serialNo} moved to ${nextDate} by Munsif ${loft.munsif}`)
    });
  };

  return (
    <div style={{ ...s.card, borderLeft: isAfter6AM ? '4px solid #dc2626' : '4px solid #16a34a' }}>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>🛡️ Munsif Duty: Form #{loft.serialNo} — {loft.loftName}</strong>
        <button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={stageRainPostpone}>🌧️ Rain: Next Day</button>
      </div>
      <div style={{ fontSize: '12px', color: isAfter6AM ? '#dc2626' : '#b45309', fontWeight: 'bold', margin: '6px 0' }}>
        {isAfter6AM
          ? '❌ 6:00 AM Cutoff Passed — Loft Eliminated (unless postponed for rain)'
          : `⏱️ Udaan: ${formatTime12h(tournament.releaseTime)} | Buffer until 06:00 AM${delay > 0 ? ` (+${delay}m → Border: ${formatTime12h(shiftedBorder)})` : ''}`}
      </div>
      {list.map((p, i) => (
        <div key={i} style={{ ...s.row, marginBottom: '4px' }}>
          <span>#{i + 1}</span>
          <input style={s.input} placeholder="Breed / Color *" value={p.breed} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], breed: e.target.value }; setList(n); }} />
          <input style={s.input} placeholder="Ring / Mohar *" value={p.ring} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], ring: e.target.value }; setList(n); }} />
        </div>
      ))}
      <button type="button" disabled={isAfter6AM} style={{ ...s.greenBtn, opacity: isAfter6AM ? 0.5 : 1 }} onClick={stageLockBirds}>🔒 Lock Birds & Get Single {count}-Digit OTP</button>
      <ConfirmActionBox pending={pendingAction} onCancel={() => setPendingAction(null)} onConfirm={async () => { await pendingAction.run(); setPendingAction(null); }} />
    </div>
  );
}
