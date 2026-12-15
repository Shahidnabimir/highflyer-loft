import React, { useState, useEffect } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getLoftTimes, getTomorrowStr, calcBirdMinutes, formatHrsMins, formatTime12h } from './tournamentUtils.js';
import ConfirmActionBox from './ConfirmActionBox.jsx';

export default function HomeEntryPortal({ tournaments, isMyOrg }) {
  const db = getFirestore();
  const myTourneys = tournaments.filter((t) => isMyOrg(t) && !getTourneyStatus(t).isEnded);
  const [tId, setTId] = useState(myTourneys[0]?.id || '');
  const [loftId, setLoftId] = useState('');
  const [customTime, setCustomTime] = useState({});
  const [relInput, setRelInput] = useState('');
  const [editingBirds, setEditingBirds] = useState(false);
  const [birdDraft, setBirdDraft] = useState([]);
  const [pendingAct, setPendingAct] = useState(null);

  const tourney = myTourneys.find((t) => t.id === tId) || myTourneys[0];
  const lofts = tourney?.lofts || [];
  const count = Number(tourney?.birdsCount) || 7;
  const loft = lofts.find((l) => l.id === loftId) || lofts[0];

  useEffect(() => {
    if (loft) {
      setBirdDraft(Array.from({ length: count }, (_, i) => ({ breed: loft.pigeonList?.[i]?.breed || '', ring: loft.pigeonList?.[i]?.ring || '' })));
      setEditingBirds(false);
    }
  }, [loft?.id, count]);

  if (!myTourneys.length) {
    return <div style={{ ...s.card, textAlign: 'center', color: '#475569', fontSize: '13px' }}>No active tournaments found for Home Entry.</div>;
  }

  const hasAllBirds = Boolean(loft && Array.from({ length: count }).every((_, i) => loft.pigeonList?.[i]?.breed?.trim() && loft.pigeonList?.[i]?.ring?.trim()));
  const showBirdsForm = !hasAllBirds || editingBirds;

  const saveLoftPatch = async (patch, logText) => {
    const updated = lofts.map((l) => {
      if (l.id !== loft.id) return l;
      const next = { ...l, ...patch };
      const { releaseTime, borderLine } = getLoftTimes(tourney, next);
      next.totalMinutes = next.birds.reduce((sum, t) => sum + calcBirdMinutes(releaseTime, borderLine, tourney.endTime, t), 0);
      return next;
    });
    await updateDoc(doc(db, 'tournaments', tourney.id), { lofts: updated, auditLogs: [...(tourney.auditLogs || []), logText] });
  };

  const saveBirdsList = async (e) => {
    e.preventDefault();
    if (birdDraft.some((b) => !b.breed.trim() || !b.ring.trim())) return alert('Please fill Breed / Color and Ring / Mohar for all birds.');
    await saveLoftPatch({ pigeonList: birdDraft }, `🕊️ HOME BIRDS SAVED | Form #${loft.serialNo}`);
    setEditingBirds(false);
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
        const firstRoof = [...(loft.firstRoofTimes || Array(count).fill(''))], status = [...(loft.birdStatuses || Array(count).fill(''))];
        firstRoof[idx] = hhmm; status[idx] = 'ON_ROOF';
        return saveLoftPatch({ birdsLocked: true, firstRoofTimes: firstRoof, birdStatuses: status }, `🏠 HOME ROOF (${hhmm}) | Form #${loft.serialNo} Bird #${idx + 1}`);
      }
    });
  };

  const stageOutcome = (idx, action) => {
    const firstTime = loft.firstRoofTimes?.[idx];
    const labels = {
      cage: `Bird #${idx + 1} Inside Cage — Count 1st Roof Time (${formatTime12h(firstTime)})`,
      flew: `Bird #${idx + 1} Flew Again (1st Time ${formatTime12h(firstTime)} Locked)`,
      falcon: `Bird #${idx + 1} Falcon / Lost (VOID 0m)`,
      wrong: `Bird #${idx + 1} Wrong Landing (VOID 0m)`
    };
    setPendingAct({
      key: `${action}_${idx}`,
      label: labels[action],
      run: () => {
        const birds = [...loft.birds], status = [...(loft.birdStatuses || Array(count).fill(''))];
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

  return (
    <div style={{ color: '#0f172a' }}>
      <div style={{ ...s.card, borderLeft: '4px solid #d97706', background: '#fffbeb', marginBottom: '10px' }}>
        <strong style={{ fontSize: '14px', color: '#b45309' }}>🏠 Organiser Home Entry Portal (WhatsApp Updates)</strong>
        <select style={{ ...s.input, marginTop: '8px' }} value={tourney.id} onChange={(e) => { setTId(e.target.value); setLoftId(''); setPendingAct(null); }}>
          {myTourneys.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.matchDate})</option>)}
        </select>
        {lofts.length > 0 && (
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', marginTop: '8px', paddingBottom: '4px' }}>
            {lofts.map((item) => (
              <button key={item.id} type="button" onClick={() => { setLoftId(item.id); setRelInput(item.actualReleaseTime || tourney.releaseTime || ''); setPendingAct(null); }} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #d97706', fontWeight: 800, fontSize: '11px', whiteSpace: 'nowrap', cursor: 'pointer', background: item.id === loft.id ? '#d97706' : '#fff', color: item.id === loft.id ? '#fff' : '#b45309' }}>
                #{item.serialNo || '01'} {item.loftName} ({formatHrsMins(item.totalMinutes)})
              </button>
            ))}
          </div>
        )}
      </div>

      {!loft ? (
        <div style={{ ...s.card, textAlign: 'center', color: '#64748b', fontSize: '12px' }}>No lofts registered in this tournament yet.</div>
      ) : showBirdsForm ? (
        <form onSubmit={saveBirdsList} style={{ ...s.card, borderLeft: '4px solid #1e3a8a' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <strong style={{ fontSize: '14px', color: '#1e3a8a' }}>🕊️ Step 1: Add Bird Rings &amp; Breeds — Form #{loft.serialNo} ({loft.loftName})</strong>
            {hasAllBirds && <button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => setEditingBirds(false)}>✕ Cancel</button>}
          </div>
          {birdDraft.map((b, i) => (
            <div key={i} style={{ ...s.row, marginBottom: '5px', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '12px', minWidth: '24px' }}>#{i + 1}</span>
              <input style={s.input} placeholder="Breed / Color *" value={b.breed} onChange={(e) => { const n = [...birdDraft]; n[i] = { ...n[i], breed: e.target.value }; setBirdDraft(n); }} required />
              <input style={s.input} placeholder="Ring / Mohar *" value={b.ring} onChange={(e) => { const n = [...birdDraft]; n[i] = { ...n[i], ring: e.target.value }; setBirdDraft(n); }} required />
            </div>
          ))}
          <button type="submit" style={{ ...s.greenBtn, marginTop: '8px' }}>💾 Save Birds &amp; Open Landing Entry</button>
        </form>
      ) : (
        <div style={{ ...s.card, borderLeft: '4px solid #16a34a' }}>
          <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
            <strong>Form #{loft.serialNo} — {loft.loftName} ({loft.district || '-'})</strong>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" style={btn('#1e3a8a')} onClick={() => setEditingBirds(true)}>✏️ Edit Birds</button>
              <button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={() => setPendingAct({ key: 'rain', label: `🌧️ Weather Postpone — Move Form #${loft.serialNo} to tomorrow`, run: () => saveLoftPatch({ rescheduledDate: getTomorrowStr(), birdsLocked: false, actualReleaseTime: '', firstRoofTimes: Array(count).fill(''), birdStatuses: Array(count).fill(''), birds: Array(count).fill(''), totalMinutes: 0 }, `🌧️ HOME RAIN POSTPONE | Form #${loft.serialNo}`) })}>🌧️ Rain: Next Day</button>
            </div>
          </div>

          <div style={{ ...s.row, alignItems: 'center', background: '#f8fafc', padding: '6px 8px', borderRadius: '6px', marginBottom: '8px', fontSize: '12px' }}>
            <span><strong>Udaan Time:</strong></span>
            <input type="time" style={{ ...s.input, width: 'auto' }} value={relInput || loft.actualReleaseTime || tourney.releaseTime || ''} onChange={(e) => setRelInput(e.target.value)} />
            <button type="button" style={btn('#16a34a')} onClick={stageStartFlight}>{loft.birdsLocked ? 'Update Udaan' : '🔒 Start Flight'}</button>
          </div>

          {loft.birds.map((finalTime, i) => {
            const firstTime = loft.firstRoofTimes?.[i], st = loft.birdStatuses?.[i], roofDone = Boolean(firstTime || pendingAct?.key === `roof_${i}`);
            return (
              <div key={i} style={{ padding: '7px 0', borderBottom: '1px solid #e2e8f0', fontSize: '12px' }}>
                <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                  <span><strong>#{i + 1}</strong> {loft.pigeonList?.[i]?.breed} ({loft.pigeonList?.[i]?.ring})</span>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', alignItems: 'center' }}>
                    {!firstTime && <input type="time" style={{ ...s.input, width: 'auto', padding: '4px 6px', fontSize: '11px' }} value={customTime[`${loft.id}_${i}`] || ''} onChange={(e) => setCustomTime({ ...customTime, [`${loft.id}_${i}`]: e.target.value })} />}
                    <button type="button" style={btn(roofDone ? '#16a34a' : '#1e293b')} onClick={() => stageRoofTouch(i)}>{firstTime ? `🟢 Roof (${formatTime12h(firstTime)})` : '1. Roof Touch'}</button>
                    {firstTime && (
                      <>
                        <button type="button" style={btn(st === 'IN_CAGE' || pendingAct?.key === `cage_${i}` ? '#16a34a' : '#0284c7')} onClick={() => stageOutcome(i, 'cage')}>✅ Inside Cage</button>
                        <button type="button" style={btn(st === 'FLEW_AGAIN' || pendingAct?.key === `flew_${i}` ? '#d97706' : '#64748b')} onClick={() => stageOutcome(i, 'flew')}>🔄 Flew Again</button>
                        <button type="button" style={btn(st === 'FALCON' || pendingAct?.key === `falcon_${i}` ? '#16a34a' : '#475569')} onClick={() => stageOutcome(i, 'falcon')}>🦅 Falcon</button>
                        <button type="button" style={btn(st === 'WRONG_LANDING' || pendingAct?.key === `wrong_${i}` ? '#dc2626' : '#475569')} onClick={() => stageOutcome(i, 'wrong')}>🚫 Wrong</button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          <ConfirmActionBox pending={pendingAct} onCancel={() => setPendingAct(null)} onConfirm={async () => { await pendingAct.run(); setPendingAct(null); }} />

          <div style={{ marginTop: '12px', border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden' }}>
            <div style={{ background: '#1e3a8a', color: '#fff', padding: '6px 10px', fontSize: '12px', fontWeight: 800, display: 'flex', justifyContent: 'space-between' }}>
              <span>📊 Live Loft Scoreboard — {loft.loftName}</span>
              <span>Total: {formatHrsMins(loft.totalMinutes)}</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ padding: '5px' }}>#</th>
                  <th style={{ padding: '5px', textAlign: 'left' }}>Bird</th>
                  <th style={{ padding: '5px' }}>Live Status</th>
                  <th style={{ padding: '5px' }}>Flight</th>
                </tr>
