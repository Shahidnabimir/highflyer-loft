import React from 'react';
import { s } from './styles.js';
import { formatTime12h } from './tournamentUtils.js';

export default function HomeBirdRows({ loft, customTime, setCustomTime, pendingAct, stageRoofTouch, stageOutcome, stageDoubleStamp }) {
  const btn = (bg) => ({ padding: '5px 8px', borderRadius: '6px', border: 'none', fontWeight: 800, fontSize: '11px', cursor: 'pointer', color: '#fff', background: bg });

  return (
    <div>
      {(loft.birds || []).map((finalTime, i) => {
        const firstTime = loft.firstRoofTimes?.[i];
        const st = loft.birdStatuses?.[i];
        const roofDone = Boolean(firstTime || pendingAct?.key === `roof_${i}`);
        const isDS = loft.doubleStampIdx !== null && loft.doubleStampIdx !== undefined && loft.doubleStampIdx !== '' && Number(loft.doubleStampIdx) === i;

        return (
          <div
            key={i}
            style={{
              padding: '7px 6px',
              borderBottom: '1px solid #e2e8f0',
              fontSize: '12px',
              background: isDS ? '#fffbeb' : 'transparent',
              borderRadius: isDS ? '6px' : '0',
            }}
          >
            <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
              <span>
                <strong>#{i + 1}</strong> {loft.pigeonList?.[i]?.breed} ({loft.pigeonList?.[i]?.ring})
                {isDS && (
                  <span style={{ marginLeft: '6px', padding: '2px 6px', borderRadius: '4px', background: '#d97706', color: '#fff', fontSize: '10px', fontWeight: 800 }}>
                    🏅 DOUBLE STAMP
                  </span>
                )}
              </span>
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', alignItems: 'center' }}>
                {!firstTime && stageDoubleStamp && (
                  <button
                    type="button"
                    onClick={() => stageDoubleStamp(i)}
                    style={{
                      padding: '4px 7px',
                      borderRadius: '6px',
                      border: '1px solid #d97706',
                      background: isDS ? '#d97706' : '#fffbeb',
                      color: isDS ? '#fff' : '#b45309',
                      fontWeight: 800,
                      fontSize: '10px',
                      cursor: 'pointer',
                    }}
                  >
                    {isDS ? '🏅 DS' : '+ DS'}
                  </button>
                )}
                {!firstTime && <input type="time" style={{ ...s.input, width: 'auto', padding: '4px 6px', fontSize: '11px' }} value={customTime[`${loft.id}_${i}`] || ''} onChange={(e) => setCustomTime({ ...customTime, [`${loft.id}_${i}`]: e.target.value })} />}
                <button type="button" style={btn(roofDone ? '#16a34a' : '#1e293b')} onClick={() => stageRoofTouch(i)}>{firstTime ? `🟢 Roof (${formatTime12h(firstTime)})` : '1. Roof Touch'}</button>
                {firstTime && (
                  <>
                    <button type="button" style={btn(st === 'IN_CAGE' ? '#16a34a' : '#0284c7')} onClick={() => stageOutcome(i, 'cage')}>✅ Cage</button>
                    <button type="button" style={btn(st === 'FLEW_AGAIN' ? '#d97706' : '#64748b')} onClick={() => stageOutcome(i, 'flew')}>🔄 Flew</button>
                    <button type="button" style={btn(st === 'FALCON' ? '#16a34a' : '#475569')} onClick={() => stageOutcome(i, 'falcon')}>🦅 Falcon</button>
                    <button type="button" style={btn(st === 'WRONG_LANDING' ? '#dc2626' : '#475569')} onClick={() => stageOutcome(i, 'wrong')}>🚫 Wrong</button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
