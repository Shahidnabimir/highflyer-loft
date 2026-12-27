import React from 'react';
import { s } from './styles.js';
import { getReleaseStatus, getLoftTimes, getTomorrowStr, calcDistanceMeters, formatTime12h } from './tournamentUtils.js';
import MunsifMorningLock from './MunsifMorningLock.jsx';
import ConfirmActionBox from './ConfirmActionBox.jsx';
import MunsifLoftSummary from './MunsifLoftSummary.jsx';

export default function MunsifLoftCard({ loft, tournament, isAdmin, coords, totalBirds, countedBirds, act, setPendingAct, manualTime, setManualTime, saveUpdate, stageRoofTouch, stageOutcome }) {
  const { isToday } = getReleaseStatus(tournament, loft);
  if (!loft.birdsLocked) {
    return <MunsifMorningLock tournament={tournament} loft={loft} count={totalBirds} onSaveUpdate={saveUpdate} isPreview={!isToday && !isAdmin} />;
  }

  const { releaseTime, borderLine } = getLoftTimes(tournament, loft);
  const dist = coords ? calcDistanceMeters(loft.lat, loft.lng, coords.lat, coords.lng) : null;
  const inZone = isAdmin || (dist !== null && dist <= 100);
  const btn = (bg) => ({ padding: '5px 8px', borderRadius: '6px', border: 'none', fontWeight: 800, fontSize: '11px', cursor: 'pointer', color: '#fff', background: bg });

  return (
    <div style={{ ...s.card, borderLeft: '4px solid #16a34a' }}>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong>🛡️ Form #{loft.serialNo} — {loft.loftName}</strong>
          <span style={{ marginLeft: '6px', padding: '2px 7px', borderRadius: '8px', fontSize: '10px', fontWeight: 800, background: inZone ? '#dcfce7' : '#fee2e2', color: inZone ? '#15803d' : '#dc2626' }}>
            {isAdmin ? '🛡️ Admin Override' : inZone ? '🟢 Green Zone' : '🔴 Outside 100m'}
          </span>
        </div>
        <button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => setPendingAct((p) => ({ ...p, [loft.id]: { key: 'rain', label: `🌧️ Move Form #${loft.serialNo} to tomorrow`, run: () => saveUpdate(loft.id, { rescheduledDate: getTomorrowStr(), birdsLocked: false, actualReleaseTime: '', firstRoofTimes: Array(totalBirds).fill(''), birdStatuses: Array(totalBirds).fill(''), birds: Array(totalBirds).fill(''), gpsChecks: Array(totalBirds).fill(null), totalMinutes: 0 }, `🌧️ RAIN POSTPONE | Form #${loft.serialNo}`) } }))}>
          🌧️ Rain: Next Day
        </button>
      </div>

      {(loft.birds || []).map((finalTime, i) => {
        const firstTime = loft.firstRoofTimes?.[i], st = loft.birdStatuses?.[i], roofDone = Boolean(firstTime || act?.key === `roof_${i}`), mKey = `${loft.id}_${i}`;
        return (
          <div key={i} style={{ padding: '7px 0', borderBottom: '1px solid #e2e8f0', fontSize: '12px' }}>
            <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
              <span><strong>#{i + 1}</strong> {loft.pigeonList?.[i]?.breed} ({loft.pigeonList?.[i]?.ring})</span>
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button type="button" style={btn(roofDone ? '#16a34a' : '#1e293b')} onClick={() => stageRoofTouch(loft, i)}>{firstTime ? `🟢 Roof (${formatTime12h(firstTime)})` : '1. Roof Touch'}</button>
                {firstTime && (
                  <>
                    <button type="button" style={btn(st === 'IN_CAGE' ? '#16a34a' : '#0284c7')} onClick={() => stageOutcome(loft, i, 'cage')}>✅ Cage</button>
                    <button type="button" style={btn(st === 'FLEW_AGAIN' ? '#d97706' : '#64748b')} onClick={() => stageOutcome(loft, i, 'flew')}>🔄 Flew</button>
                    <button type="button" style={btn(st === 'FALCON' ? '#16a34a' : '#475569')} onClick={() => stageOutcome(loft, i, 'falcon')}>🦅 Falcon</button>
                    <button type="button" style={btn(st === 'WRONG_LANDING' ? '#dc2626' : '#475569')} onClick={() => stageOutcome(loft, i, 'wrong')}>🚫 Wrong</button>
                  </>
                )}
                {isAdmin && (
                  <>
                    <input type="time" value={manualTime[mKey] || ''} onChange={(e) => setManualTime({ ...manualTime, [mKey]: e.target.value })} style={{ padding: '3px 5px', fontSize: '11px', border: '1px solid #cbd5e1', borderRadius: '5px' }} />
                    <button type="button" style={btn('#7c3aed')} onClick={() => manualTime[mKey] && stageOutcome(loft, i, 'manual', manualTime[mKey])}>Set</button>
                    {(firstTime || finalTime) && <button type="button" style={btn('#dc2626')} onClick={() => stageOutcome(loft, i, 'reset')}>↺</button>}
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })}

      <ConfirmActionBox pending={act} onCancel={() => setPendingAct((p) => ({ ...p, [loft.id]: null }))} onConfirm={async () => { await act.run(); setPendingAct((p) => ({ ...p, [loft.id]: null })); }} />
      <MunsifLoftSummary loft={loft} releaseTime={releaseTime} borderLine={borderLine} endTime={tournament.endTime} totalBirds={totalBirds} countedBirds={countedBirds} />
    </div>
  );
}
