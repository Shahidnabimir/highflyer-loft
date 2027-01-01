import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getLoftTimes, getTomorrowStr, calcBestBirdsTotal, calcBirdMinutes, formatHrsMins, formatTime12h } from './tournamentUtils.js';
import ConfirmActionBox from './ConfirmActionBox.jsx';
import HomeScoreTable from './HomeScoreTable.jsx';
import HomeStepOneForm from './HomeStepOneForm.jsx';
import HomeBirdRows from './HomeBirdRows.jsx';

export default function HomeEntryPortal({ tournaments, isMyOrg }) {
  const db = getFirestore();
  const myTourneys = tournaments.filter((t) => isMyOrg(t) && !getTourneyStatus(t).isEnded);
  const [tId, setTId] = useState(myTourneys[0]?.id || '');
  const [loftId, setLoftId] = useState('');
  const [customTime, setCustomTime] = useState({});
  const [relInput, setRelInput] = useState('');
  const [editingStep1, setEditingStep1] = useState(false);
  const [pendingAct, setPendingAct] = useState(null);

  const tourney = myTourneys.find((t) => t.id === tId) || myTourneys[0];
  const lofts = tourney?.lofts || [];
  const totalBirds = Number(tourney?.totalBirds || tourney?.birdsCount) || 7;
  const countedBirds = Math.min(Number(tourney?.countedBirds) || totalBirds, totalBirds);
  const loft = lofts.find((l) => l.id === loftId) || lofts[0];

  if (!myTourneys.length) return <div style={{ ...s.card, textAlign: 'center', color: '#475569', fontSize: '13px' }}>No active tournaments found for Home Entry.</div>;

  const hasAllBirds = Boolean(loft && loft.munsif?.trim() && Array.from({ length: totalBirds }).every((_, i) => loft.pigeonList?.[i]?.breed?.trim() && loft.pigeonList?.[i]?.ring?.trim()));
  const showStep1 = !hasAllBirds || editingStep1;

  const dsFee = Number(tourney?.doubleStampFee) || 0;
  const dsEntries = lofts
    .filter((l) => l.doubleStampIdx !== null && l.doubleStampIdx !== undefined && l.doubleStampIdx !== '' && !l.isCancelled)
    .map((l) => {
      const idx = Number(l.doubleStampIdx);
      const birdTime = l.birds?.[idx] || '';
      const { releaseTime: rTime, borderLine: bLine } = getLoftTimes(tourney, l);
      const mins = calcBirdMinutes(rTime, bLine, tourney.endTime, birdTime);
      return {
        loftName: l.loftName,
        birdIdx: idx,
        ring: l.pigeonList?.[idx]?.ring || `#${idx + 1}`,
        landTime: birdTime,
        mins,
        isFlying: Boolean(l.birdsLocked && !birdTime),
      };
    });
  const dsValidLanded = dsEntries.filter((e) => e.mins > 0).sort((a, b) => b.mins - a.mins);
  const dsWinner = dsValidLanded[0] || null;
  const dsFlyingCount = dsEntries.filter((e) => e.isFlying).length;
  const dsPrizePool = Number(tourney?.doubleStampPrize) || dsEntries.length * dsFee;

  const saveLoftPatch = async (patch, logText) => {
    const updated = lofts.map((l) => {
      if (l.id !== loft.id) return l;
      const next = { ...l, ...patch };
      const { releaseTime, borderLine } = getLoftTimes(tourney, next);
      next.totalMinutes = calcBestBirdsTotal(next.birds || [], releaseTime, borderLine, tourney.endTime, countedBirds).totalMinutes;
      return next;
    });
    await updateDoc(doc(db, 'tournaments', tourney.id), { lofts: updated, auditLogs: [...(tourney.auditLogs || []), logText] });
  };

  const handleSaveStepOne = async ({ munsif, munsif2, pigeonList, doubleStampIdx }) => {
    const nextDsIdx = doubleStampIdx !== undefined ? doubleStampIdx : (loft.doubleStampIdx ?? null);
    await saveLoftPatch(
      { munsif, munsif2, pigeonList, doubleStampIdx: nextDsIdx },
      `🕊️ HOME MUNSIFS (${munsif}${munsif2 ? ` & ${munsif2}` : ''}) & BIRDS SAVED${nextDsIdx !== null ? ` | 🏅 Double Stamp: Bird #${Number(nextDsIdx) + 1}` : ''} | Form #${loft.serialNo}`
    );
    setEditingStep1(false);
  };

  const stageDoubleStamp = (idx) => {
    const isRemoving = Number(loft.doubleStampIdx) === idx && loft.doubleStampIdx !== null && loft.doubleStampIdx !== '';
    setPendingAct({
      key: `ds_${idx}`,
      label: isRemoving
        ? `Remove Double Stamp from Form #${loft.serialNo} Bird #${idx + 1}`
        : `🏅 Set Bird #${idx + 1} (${loft.pigeonList?.[idx]?.ring || ''}) as Double Stamp for Form #${loft.serialNo}`,
      run: () =>
        saveLoftPatch(
          { doubleStampIdx: isRemoving ? null : idx },
          `🏅 DOUBLE STAMP ${isRemoving ? 'REMOVED' : `SET: Bird #${idx + 1}`} | Form #${loft.serialNo}`
        ),
    });
  };

  const stageStartFlight = () => {
    const chosenRel = relInput || loft.actualReleaseTime || tourney.releaseTime;
    if (!chosenRel) return alert('Enter the Udaan Time (HH:MM) first.');
    setPendingAct({ key: 'start', label: `Start Flight for Form #${loft.serialNo} at ${formatTime12h(chosenRel)}`, run: () => saveLoftPatch({ birdsLocked: true, actualReleaseTime: chosenRel }, `🏠 HOME ENTRY START (${chosenRel}) | Form #${loft.serialNo}`) });
  };

  const stageRoofTouch = (idx) => {
    if (loft.firstRoofTimes?.[idx]) return;
    const hhmm = customTime[`${loft.id}_${idx}`];
    if (!hhmm) return alert(`Enter the WhatsApp landing time (HH:MM) for Bird #${idx + 1} first.`);
    setPendingAct({ key: `roof_${idx}`, label: `Bird #${idx + 1} 1st Roof Touch at ${formatTime12h(hhmm)}`, run: () => {
      const firstRoof = [...(loft.firstRoofTimes || Array(totalBirds).fill(''))], status = [...(loft.birdStatuses || Array(totalBirds).fill(''))];
      firstRoof[idx] = hhmm; status[idx] = 'ON_ROOF';
      return saveLoftPatch({ birdsLocked: true, firstRoofTimes: firstRoof, birdStatuses: status }, `🏠 HOME ROOF (${hhmm}) | Form #${loft.serialNo} Bird #${idx + 1}`);
    } });
  };

  const stageOutcome = (idx, action) => {
    const firstTime = loft.firstRoofTimes?.[idx];
    const labels = { cage: `Bird #${idx + 1} Inside Cage — Count (${formatTime12h(firstTime)})`, flew: `Bird #${idx + 1} Flew Again`, falcon: `Bird #${idx + 1} Falcon (VOID 0m)`, wrong: `Bird #${idx + 1} Wrong Landing (VOID 0m)` };
    setPendingAct({ key: `${action}_${idx}`, label: labels[action], run: () => {
      const birds = [...(loft.birds || [])], status = [...(loft.birdStatuses || Array(totalBirds).fill(''))];
      if (action === 'cage') { birds[idx] = firstTime; status[idx] = 'IN_CAGE'; }
      else if (action === 'flew') { birds[idx] = ''; status[idx] = 'FLEW_AGAIN'; }
      else if (action === 'falcon') { birds[idx] = 'VOID'; status[idx] = 'FALCON'; }
      else if (action === 'wrong') { birds[idx] = 'VOID'; status[idx] = 'WRONG_LANDING'; }
      return saveLoftPatch({ birds, birdStatuses: status }, `🏠 HOME ${action.toUpperCase()} | Form #${loft.serialNo} Bird #${idx + 1}`);
    } });
  };

  const btn = (bg) => ({ padding: '5px 8px', borderRadius: '6px', border: 'none', fontWeight: 800, fontSize: '11px', cursor: 'pointer', color: '#fff', background: bg });
  const { releaseTime, borderLine } = loft ? getLoftTimes(tourney, loft) : { releaseTime: '', borderLine: '' };
  const munsifLabel = loft ? `${loft.munsif || 'Unassigned'}${loft.munsif2 ? ` & ${loft.munsif2}` : ''}` : '';

  return (
    <div style={{ color: '#0f172a' }}>
      <div style={{ ...s.card, borderLeft: '4px solid #d97706', background: '#fffbeb', marginBottom: '10px' }}>
        <strong style={{ fontSize: '14px', color: '#b45309' }}>🏠 Organiser Home Entry Portal (WhatsApp Updates)</strong>
        <select style={{ ...s.input, marginTop: '8px' }} value={tourney.id} onChange={(e) => { setTId(e.target.value); setLoftId(''); setEditingStep1(false); setPendingAct(null); }}>
          {myTourneys.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.matchDate})</option>)}
        </select>

        {(dsEntries.length > 0 || dsPrizePool > 0) && (
          <div style={{ marginTop: '8px', padding: '7px 10px', background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '8px', fontSize: '11.5px', color: '#78350f' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
              <strong>🏅 Double Stamp Pool: {dsPrizePool > 0 ? `₹${dsPrizePool}` : `${dsEntries.length} Lofts`}</strong>
              <span><strong>In Air:</strong> {dsFlyingCount} / {dsEntries.length}</span>
            </div>
            {dsWinner ? (
              <div style={{ marginTop: '3px', color: '#92400e' }}>
                👑 <strong>Double Stamp Leader:</strong> {dsWinner.loftName} — Bird #{dsWinner.birdIdx + 1} ({dsWinner.ring}) • <strong>{formatHrsMins(dsWinner.mins)}</strong> ({formatTime12h(dsWinner.landTime)})
              </div>
            ) : (
              <div style={{ marginTop: '3px', color: '#92400e' }}>⏳ Waiting for first Double Stamp bird to land validly...</div>
            )}
          </div>
        )}

        {lofts.length > 0 && (
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', marginTop: '8px', paddingBottom: '4px' }}>
            {lofts.map((item) => (
              <button key={item.id} type="button" onClick={() => { setLoftId(item.id); setRelInput(item.actualReleaseTime || tourney.releaseTime || ''); setEditingStep1(false); setPendingAct(null); }} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #d97706', fontWeight: 800, fontSize: '11px', whiteSpace: 'nowrap', cursor: 'pointer', background: item.id === loft.id ? '#d97706' : '#fff', color: item.id === loft.id ? '#fff' : '#b45309' }}>
                #{item.serialNo || '01'} {item.loftName} ({formatHrsMins(item.totalMinutes)}){item.doubleStampIdx !== null && item.doubleStampIdx !== undefined && item.doubleStampIdx !== '' ? ' 🏅' : ''}
              </button>
            ))}
          </div>
        )}
      </div>

      {!loft ? (
        <div style={{ ...s.card, textAlign: 'center', color: '#64748b', fontSize: '12px' }}>No lofts registered in this tournament yet.</div>
      ) : showStep1 ? (
        <HomeStepOneForm loft={loft} count={totalBirds} hasAllBirds={hasAllBirds} onSaveStepOne={handleSaveStepOne} onCancel={() => setEditingStep1(false)} />
      ) : (
        <div style={{ ...s.card, borderLeft: '4px solid #16a34a' }}>
          <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
            <div>
              <strong>Form #{loft.serialNo} — {loft.loftName} ({loft.district || '-'})</strong>
              <div style={{ fontSize: '11.5px', color: '#065f46', fontWeight: 800 }}>
                🛡️ Munsif: {munsifLabel}
                {loft.doubleStampIdx !== null && loft.doubleStampIdx !== undefined && loft.doubleStampIdx !== '' && (
                  <span style={{ marginLeft: '8px', color: '#b45309' }}>• 🏅 Double Stamp: Bird #{Number(loft.doubleStampIdx) + 1}</span>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button type="button" style={btn('#1e3a8a')} onClick={() => setEditingStep1(true)}>✏️ Edit Munsif / Birds</button>
              <button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => setPendingAct({ key: 'rain', label: `🌧️ Move Form #${loft.serialNo} to tomorrow`, run: () => saveLoftPatch({ isCancelled: false, cancelReason: '', rescheduledDate: getTomorrowStr(), birdsLocked: false, actualReleaseTime: '', firstRoofTimes: Array(totalBirds).fill(''), birdStatuses: Array(totalBirds).fill(''), birds: Array(totalBirds).fill(''), totalMinutes: 0 }, `🌧️ HOME RAIN POSTPONE | Form #${loft.serialNo}`) })}>🌧️ Rain: Next Day</button>
              {loft.isCancelled ? (
                <button type="button" style={btn('#16a34a')} onClick={() => setPendingAct({ key: 'restore', label: `↩️ Restore Form #${loft.serialNo} to active game`, run: () => saveLoftPatch({ isCancelled: false, cancelReason: '' }, `↩️ LOFT RESTORED | Form #${loft.serialNo}`) })}>↩️ Restore Loft</button>
              ) : (
                <button type="button" style={btn('#dc2626')} onClick={() => {
                  const reason = window.prompt('Enter reason (e.g. Weather Issue / Family Emergency):', 'Weather / Family Issue');
                  if (!reason) return;
                  setPendingAct({ key: 'cancel', label: `🚫 Cancel Form #${loft.serialNo} (${reason})`, run: () => saveLoftPatch({ isCancelled: true, cancelReason: reason.trim(), birdsLocked: false, birds: Array(totalBirds).fill(''), totalMinutes: 0 }, `🚫 LOFT CANCELLED (${reason.trim()}) | Form #${loft.serialNo}`) });
                }}>🚫 Cancel Day</button>
              )}
            </div>
          </div>

          <div style={{ ...s.row, alignItems: 'center', background: '#f8fafc', padding: '6px 8px', borderRadius: '6px', marginBottom: '8px', fontSize: '12px' }}>
            <span><strong>Udaan Time:</strong></span>
            <input type="time" style={{ ...s.input, width: 'auto' }} value={relInput || loft.actualReleaseTime || tourney.releaseTime || ''} onChange={(e) => setRelInput(e.target.value)} />
            <button type="button" style={btn('#16a34a')} onClick={stageStartFlight}>{loft.birdsLocked ? 'Update Udaan' : '🔒 Start Flight'}</button>
          </div>

          <HomeBirdRows loft={loft} customTime={customTime} setCustomTime={setCustomTime} pendingAct={pendingAct} stageRoofTouch={stageRoofTouch} stageOutcome={stageOutcome} stageDoubleStamp={stageDoubleStamp} />
          <ConfirmActionBox pending={pendingAct} onCancel={() => setPendingAct(null)} onConfirm={async () => { await pendingAct.run(); setPendingAct(null); }} />
          <HomeScoreTable loft={loft} tourney={tourney} releaseTime={releaseTime} borderLine={borderLine} />
        </div>
      )}
    </div>
  );
}
