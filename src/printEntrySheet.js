import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getLoftTimes, getTomorrowStr, calcBestBirdsTotal, formatHrsMins, formatTime12h } from './tournamentUtils.js';
import ConfirmActionBox from './ConfirmActionBox.jsx';
import HomeScoreTable from './HomeScoreTable.jsx';
import HomeStepOneForm from './HomeStepOneForm.jsx';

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

  if (!myTourneys.length) {
    return <div style={{ ...s.card, textAlign: 'center', color: '#475569', fontSize: '13px' }}>No active tournaments found for Home Entry.</div>;
  }

  const hasAllBirds = Boolean(loft && loft.munsif?.trim() && Array.from({ length: totalBirds }).every((_, i) => loft.pigeonList?.[i]?.breed?.trim() && loft.pigeonList?.[i]?.ring?.trim()));
  const showStep1 = !hasAllBirds || editingStep1;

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

  const handleSaveStepOne = async ({ munsif, munsif2, pigeonList }) => {
    await saveLoftPatch({ munsif, munsif2, pigeonList }, `🕊️ HOME MUNSIFS (${munsif}${munsif2 ? ` & ${munsif2}` : ''}) & BIRDS SAVED | Form #${loft.serialNo}`);
    setEditingStep1(false);
  };

  const stageStartFlight = () => {
    const chosenRel = relInput || loft.actualReleaseTime || tourney.releaseTime;
    if (!chosenRel) return alert('Enter the Udaan Time (HH:MM) first.');
    setPendingAct({
      key: 'start',
      label: `Start Flight for Form #${loft.serialNo} at ${formatTime12h(chosenRel)}`,
      run: () => saveLoftPatch({ birdsLocked: true, actualReleaseTime: chosenRel }, `🏠 HOME ENTRY START (${chosenRel}) | Form #${loft.serialNo}`)
    });
  };

  const stageRoofTouch = (idx) => {
    if (loft.firstRoofTimes?.[idx]) return;
    const hhmm = customTime[`${loft.id}_${idx}`];
    if (!hhmm) return alert(`Enter the WhatsApp landing time (HH:MM) for Bird #${idx + 1} first.`);
    setPendingAct({
      key: `roof_${idx}`,
      label: `Bird #${idx + 1} 1st Roof Touch at ${formatTime12h(hhmm)}`,
      run: () => {
        const firstRoof = [...(loft.firstRoofTimes || Array(totalBirds).fill(''))], status = [...(loft.birdStatuses || Array(totalBirds).fill(''))];
        firstRoof[idx] = hhmm; status[idx] = 'ON_ROOF';
        return saveLoftPatch({ birdsLocked: true, firstRoofTimes: firstRoof, birdStatuses: status }, `🏠 HOME ROOF (${hhmm}) | Form #${loft.serialNo} Bird #${idx + 1}`);
      }
    });
  };

  const stageOutcome = (idx, action) => {
    const firstTime = loft.firstRoofTimes?.[idx];
    const labels = {
      cage: `Bird #${idx + 1} Inside Cage — Count (${formatTime12h(firstTime)})`,
      flew: `Bird #${idx + 1} Flew Again`,
      falcon: `Bird #${idx + 1} Falcon (VOID 0m)`,
      wrong: `Bird #${idx + 1} Wrong Landing (VOID 0m)`
    };
    setPendingAct({
      key: `${action}_${idx}`,
      label: labels[action],
      run: () => {
        const birds = [...(loft.birds || [])], status = [...(loft.birdStatuses || Array(totalBirds).fill(''))];
        if (action === 'cage') { birds[idx] = firstTime; status[idx] = 'IN_CAGE'; }
        else if (action === 'flew') { birds[idx] = ''; status[idx] = 'FLEW_AGAIN'; }
        else if (action === 'falcon') { birds[idx] = 'VOID'; status[idx] = 'FALCON'; }
        else if (action === 'wrong') { birds[idx] = 'VOID'; status[idx] = 'WRONG_LANDING'; }
        return saveLoftPatch({ birds, birdStatuses: status }, `🏠 HOME ${action.toUpperCase()} | Form #${loft.serialNo} Bird #${idx + 1}`);
      }
    });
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
        {lofts.length > 0 && (
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', marginTop: '8px', paddingBottom: '4px' }}>
            {lofts.map((item) => (
              <button key={item.id} type="button" onClick={() => { setLoftId(item.id); setRelInput(item.actualReleaseTime || tourney.releaseTime || ''); setEditingStep1(false); setPendingAct(null); }} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #d97706', fontWeight: 800, fontSize: '11px', whiteSpace: 'nowrap', cursor: 'pointer', background: item.id === loft.id ? '#d97706' : '#fff', color: item.id === loft.id ? '#fff' : '#b45309' }}>
                #{item.serialNo || '01'} {item.loftName} ({formatHrsMins(item.totalMinutes)})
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
              <div style={{ fontSize: '11.5px', color: '#065f46', fontWeight: 800 }}>🛡️ Munsif: {munsifLabel}</div>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" style={btn('#1e3a8a')} onClick={() => setEditingStep1(true)}>✏️ Edit Munsif / Birds</button>
              <button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => setPendingAct({ key: 'rain', label: `🌧️ Move Form #${loft.serialNo} to tomorrow`, run: () => saveLoftPatch({ rescheduledDate: getTomorrowStr(), birdsLocked: false, actualReleaseTime: '', firstRoofTimes: Array(totalBirds).fill(''), birdStatuses: Array(totalBirds).fill(''), birds: Array(totalBirds).fill(''), totalMinutes: 0 }, `🌧️ HOME RAIN POSTPONE | Form #${loft.serialNo}`) })}>🌧️ Rain: Next Day</button>
            </div>
          </div>

          <div style={{ ...s.row, alignItems: 'center', background: '#f8fafc', padding: '6px 8px', borderRadius: '6px', marginBottom: '8px', fontSize: '12px' }}>
            <span><strong>Udaan Time:</strong></span>
            <input type="time" style={{ ...s.input, width: 'auto' }} value={relInput || loft.actualReleaseTime || tourney.releaseTime || ''} onChange={(e) => setRelInput(e.target.value)} />
            <button type="button" style={btn('#16a34a')} onClick={stageStartFlight}>{loft.birdsLocked ? 'Update Udaan' : '🔒 Start Flight'}</button>
          </div>

          {(loft.birds || []).map((finalTime, i) => {
            const firstTime = loft.firstRoofTimes?.[i], st = loft.birdStatuses?.[i], roofDone = Boolean(firstTime || pendingAct?.key === `roof_${i}`);
            return (
              <div key={i} style={{ padding: '7px 0', borderBottom: '1px solid #e2e8f0', fontSize: '12px' }}>
                <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                  <span><strong>#{i + 1}</strong> {loft.pigeonList?.[i]?.breed} ({loft.pigeonList?.[i]?.ring})</span>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', alignItems: 'center' }}>
                    {!firstTime && <input type="time" style={{ ...s.input, width: 'auto', padding: '4px 6px', fontSize: '11px' }} value={customTime[`${loft.id}_${i}`] || ''} onChange={(e) => setCustomTime({ ...customTime, [`${loft.id}_${i}`]: e.target.value })} />}
                    <button type="button" style={btn(roofDone ? '#16a34a' : '#1e293b')} onClick={() => stageRoofTouch(i)}>{firstTime ? `🟢 Roof (${formatTime12h(firstTime)})` : '1. Roof Touch'}</button>
