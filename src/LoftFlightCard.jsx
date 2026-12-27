import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getLoftDate, getLoftTimes, getTourneyStatus, calcBirdMinutes, calcBestBirdsTotal, formatHrsMins, calcDistanceMeters, formatTime12h } from './tournamentUtils.js';
import { printEntrySheet } from './printEntrySheet.js';

export default function LoftFlightCard({ loft, rank, tournament, canEdit, isOwner, onLogLanding, onRemove }) {
  const db = getFirestore();
  const [fillOpen, setFillOpen] = useState(false);
  const [munsif, setMunsif] = useState(loft.munsif || '');
  const [munsifId, setMunsifId] = useState(loft.munsifId || '');
  const [flightDate, setFlightDate] = useState(getLoftDate(tournament, loft));

  const birdsArr = Array.isArray(loft.birds) ? loft.birds : [];
  const totalBirds = Number(tournament.totalBirds || tournament.birdsCount) || birdsArr.length || 7;
  const countedBirds = Math.min(Number(tournament.countedBirds) || totalBirds, totalBirds);

  const { releaseTime, borderLine, delay } = getLoftTimes(tournament, loft);
  const { totalMinutes, countedSet, validCount } = calcBestBirdsTotal(
    birdsArr,
    releaseTime,
    borderLine,
    tournament.endTime,
    countedBirds
  );

  const activeFlightDate = getLoftDate(tournament, loft);
  const { isEnded } = getTourneyStatus(tournament);
  const isMunsifLocked = Boolean(loft.birdsLocked || isEnded);
  const isTop3 = rank < 3 && totalMinutes > 0;
  const rankBadge = rank === 0 ? '🥇 #1' : rank === 1 ? '🥈 #2' : rank === 2 ? '🥉 #3' : `#${rank + 1}`;

  const saveScheduleAndMunsif = async () => {
    if (isMunsifLocked) return alert('Munsif is locked once birds are locked or tournament has ended.');
    if (!munsif.trim() || !munsifId.trim()) return alert('Please enter both Munsif Name and Munsif User ID.');
    const updated = (tournament.lofts || []).map((l) =>
      l.id === loft.id ? { ...l, munsif: munsif.trim(), munsifId: munsifId.trim(), flightDate, rescheduledDate: '' } : l
    );
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated });
    setFillOpen(false);
  };

  const deleteMunsif = async () => {
    if (isMunsifLocked) return alert('Munsif is locked once birds are locked or tournament has ended.');
    if (!window.confirm(`Remove assigned Munsif (${loft.munsif}) from Form #${loft.serialNo}?`)) return;
    const updated = (tournament.lofts || []).map((l) =>
      l.id === loft.id ? { ...l, munsif: '', munsifId: '' } : l
    );
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated });
    setMunsif(''); setMunsifId(''); setFillOpen(false);
  };

  const handleGpsLand = (idx) => {
    const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6);
        const dist = calcDistanceMeters(loft.lat, loft.lng, lat, lng);
        onLogLanding(loft.id, idx, hhmm, { ok: dist !== null && dist <= 100, dist, lat, lng });
      },
      () => onLogLanding(loft.id, idx, hhmm, { ok: false, dist: null, lat: null, lng: null })
    );
  };

  return (
    <div style={{
      ...s.card,
      color: '#0f172a',
      borderLeft: isTop3 ? '5px solid #16a34a' : '4px solid #1e3a8a',
      background: isTop3 ? 'linear-gradient(180deg, #dcfce7 0%, #f0fdf4 100%)' : '#ffffff',
      border: isTop3 ? '1px solid #86efac' : undefined,
      marginBottom: '12px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
        <div>
          <div style={{ fontSize: '16px', fontWeight: 900, color: isTop3 ? '#14532d' : '#0f172a' }}>
            {rankBadge} {loft.loftName} <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>(Form #{loft.serialNo || '01'})</span>
          </div>
          <div style={{ fontSize: '12px', color: '#334155', marginTop: '3px' }}>
            District: <strong>{loft.district || '-'}</strong> | Ustad: <strong>{loft.ustad || '-'}</strong> | Munsif: <strong>{loft.munsif || 'Not Assigned'}</strong>
          </div>
          <div style={{ fontSize: '11px', color: '#0369a1', marginTop: '2px' }}>
            📅 Date: <strong>{activeFlightDate || 'TBD'}</strong> | ⏰ Udaan: <strong>{formatTime12h(releaseTime)}</strong> | Border: <strong>{formatTime12h(borderLine)}</strong>{delay > 0 ? ` (+${delay}m)` : ''}
          </div>
        </div>
        <div style={{ textAlign: 'right', background: isTop3 ? '#bbf7d0' : '#f0fdf4', padding: '6px 10px', borderRadius: '8px', border: '1px solid #4ade80' }}>
          <strong style={{ fontSize: '15px', color: '#14532d' }}>{formatHrsMins(totalMinutes)}</strong>
          <div style={{ fontSize: '11px', color: '#15803d', fontWeight: 700 }}>
            Counted: {Math.min(validCount, countedBirds)}/{countedBirds} (of {totalBirds})
          </div>
        </div>
      </div>

      {fillOpen && !isMunsifLocked && (
        <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '10px' }}>
          <div style={{ marginBottom: '6px' }}>
            <label style={s.label}>Loft Flight Date ({tournament.matchDate} → {tournament.matchEndDate || tournament.matchDate})</label>
            <input type="date" min={tournament.matchDate} max={tournament.matchEndDate || tournament.matchDate} style={s.input} value={flightDate} onChange={(e) => setFlightDate(e.target.value)} />
          </div>
          <div style={s.row}>
            <input style={s.input} placeholder="Assigned Munsif Name *" value={munsif} onChange={(e) => setMunsif(e.target.value)} />
            <input style={s.input} placeholder="Munsif User ID (Email or UID) *" value={munsifId} onChange={(e) => setMunsifId(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
            <button type="button" style={{ ...s.greenBtn, flex: 1 }} onClick={saveScheduleAndMunsif}>💾 Save Flight Date &amp; Munsif</button>
            {(loft.munsif || loft.munsifId) && (
              <button type="button" style={{ padding: '8px 12px', fontSize: '12px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontWeight: 700, cursor: 'pointer' }} onClick={deleteMunsif}>
                🗑️ Delete Munsif
              </button>
            )}
          </div>
        </div>
      )}

      <div style={{ overflowX: 'auto', marginTop: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', color: '#0f172a' }}>
          <thead>
            <tr style={{ background: isTop3 ? '#15803d' : '#1e3a8a', color: '#fff' }}>
              <th style={{ padding: '7px 8px', textAlign: 'center', width: '36px' }}>#</th>
              <th style={{ padding: '7px 8px', textAlign: 'left' }}>Breed / Ring</th>
              <th style={{ padding: '7px 8px', textAlign: 'center' }}>Baithak</th>
              <th style={{ padding: '7px 8px', textAlign: 'center' }}>Flight (Best {countedBirds})</th>
              <th style={{ padding: '7px 8px', textAlign: 'center' }}>GPS</th>
            </tr>
          </thead>
          <tbody>
            {birdsArr.map((time, i) => {
              const p = loft.pigeonList?.[i] || {};
              const mins = calcBirdMinutes(releaseTime, borderLine, tournament.endTime, time);
              const isCounted = countedSet.has(i);
              const isDropped = mins > 0 && !isCounted;
              const gps = loft.gpsChecks?.[i];
              const st = loft.birdStatuses?.[i];
              return (
                <tr key={i} style={{
                  borderBottom: '1px solid #e2e8f0',
                  background: isDropped ? '#fffbeb' : (i % 2 === 0 ? '#fff' : '#f8fafc'),
                  opacity: isDropped ? 0.8 : 1
                }}>
                  <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 700 }}>{i + 1}</td>
                  <td style={{ padding: '7px 8px', textAlign: 'left', fontWeight: 600 }}>{p.breed || '-'} / {p.ring || '-'}</td>
                  <td style={{ padding: '7px 8px', textAlign: 'center' }}>
                    {st === 'FALCON' ? <span style={{ color: '#dc2626', fontWeight: 700 }}>🦅 FALCON</span>
                      : st === 'WRONG_LANDING' ? <span style={{ color: '#dc2626', fontWeight: 700 }}>🚫 WRONG LANDING</span>
                      : st === 'FLEW_AGAIN' ? <span style={{ color: '#d97706', fontWeight: 700 }}>🔄 FLEW AGAIN</span>
                      : time === 'VOID' ? <span style={{ color: '#dc2626', fontWeight: 700 }}>VOID</span>
                      : time ? <strong>{formatTime12h(time)}</strong>
                      : loft.firstRoofTimes?.[i] ? <span style={{ color: '#0369a1', fontWeight: 700 }}>⏳ {formatTime12h(loft.firstRoofTimes[i])}</span>
                      : '-'}
                    {canEdit && (
                      <button type="button" style={{ ...s.greenBtn, width: 'auto', padding: '2px 7px', fontSize: '11px', marginLeft: '6px' }} onClick={() => handleGpsLand(i)}>
                        📍 Land
                      </button>
                    )}
                  </td>
                  <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 700, color: isDropped ? '#b45309' : mins > 0 ? '#166534' : time ? '#dc2626' : '#64748b' }}>
                    {isDropped ? (
                      <span title="Early bird skipped (outside top counted birds)">
                        <span style={{ textDecoration: 'line-through' }}>{formatHrsMins(mins)}</span>{' '}
                        <span style={{ fontSize: '10px', background: '#fef3c7', padding: '1px 5px', borderRadius: '4px', border: '1px solid #fcd34d' }}>SKIP</span>
                      </span>
