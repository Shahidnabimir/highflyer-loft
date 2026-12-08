import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, calcBirdMinutes, formatHrsMins, calcDistanceMeters } from './tournamentUtils.js';

export default function MunsifGate({ tournament, user }) {
  const db = getFirestore();
  const authUser = user || getAuth().currentUser;
  const myEmail = (authUser?.email || '').trim().toLowerCase();
  const myUid = (authUser?.uid || '').trim().toLowerCase();
  const count = Number(tournament.birdsCount) || 7;
  const [drafts, setDrafts] = useState({});
  const [otpInput, setOtpInput] = useState({});
  const [busy, setBusy] = useState(false);
  const { isMatchDay, isEnded } = getTourneyStatus(tournament);

  if (!isMatchDay || isEnded || (!myEmail && !myUid)) return null;
  const assigned = (tournament.lofts || []).filter((l) => {
    const t = (l.munsifId || '').trim().toLowerCase();
    return t && (t === myEmail || t === myUid);
  });
  if (!assigned.length) return null;

  const lockMorningBirds = async (loft) => {
    const list = drafts[loft.id] || loft.pigeonList || Array.from({ length: count }, () => ({ breed: '', ring: '' }));
    if (list.some((p) => !p.breed?.trim() || !p.ring?.trim())) return alert('Fill Breed & Ring/Mohar for all participating birds first.');
    const min = Math.pow(10, count - 1);
    const birdOtp = String(Math.floor(min + Math.random() * 9 * min));
    const updated = tournament.lofts.map((l) => (l.id === loft.id ? { ...l, pigeonList: list, birdsLocked: true, birdOtp } : l));
    const log = `PRE-UDAAN | Form #${loft.serialNo} (${loft.loftName}) ${count} birds locked by Munsif ${loft.munsif}`;
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), log] });
  };

  const logBaithak = (loft, idx) => {
    if (!loft.birdsLocked) return alert('Submit & lock morning birds first to generate your OTP.');
    if ((otpInput[loft.id] || '').trim() !== loft.birdOtp) return alert(`Enter your ${count}-digit Bird OTP to log landing.`);
    setBusy(true);
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    navigator.geolocation?.getCurrentPosition(async (pos) => {
      const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6);
      const dist = calcDistanceMeters(loft.lat, loft.lng, lat, lng);
      const ok = dist !== null && dist <= 100;
      const updated = tournament.lofts.map((l) => {
        if (l.id !== loft.id) return l;
        const birds = [...l.birds], gpsChecks = [...(l.gpsChecks || Array(count).fill(null))];
        birds[idx] = hhmm; gpsChecks[idx] = { ok, dist, lat, lng };
        const totalMinutes = birds.reduce((sum, t) => sum + calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t), 0);
        return { ...l, birds, gpsChecks, totalMinutes };
      });
      const log = `${hhmm} | Form #${loft.serialNo} Bird #${idx + 1} landed | Munsif: ${loft.munsif} | GPS: ${ok ? 'OK' : 'FLAG'} (${dist}m)`;
      await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated, auditLogs: [...(tournament.auditLogs || []), log] });
      setBusy(false);
    }, () => { setBusy(false); alert('Enable GPS Location to log landing.'); }, { enableHighAccuracy: true });
  };

  return (
    <div>
      {assigned.map((loft) => {
        const list = drafts[loft.id] || loft.pigeonList || Array.from({ length: count }, () => ({ breed: '', ring: '' }));
        return (
          <div key={loft.id} style={{ ...s.card, borderLeft: '4px solid #16a34a' }}>
            <strong>🛡️ Munsif Duty: Form #{loft.serialNo} — {loft.loftName} ({count} Birds)</strong>
            {!loft.birdsLocked ? (
              <div style={{ marginTop: '8px' }}>
                <div style={{ fontSize: '12px', color: '#b45309', marginBottom: '6px' }}>Morning Selection: Submit all {count} selected birds before Udaan ({tournament.releaseTime}) to get your {count}-digit OTP.</div>
                {list.map((p, i) => (
                  <div key={i} style={{ ...s.row, marginBottom: '4px' }}>
                    <span>#{i + 1}</span>
                    <input style={s.input} placeholder="Breed / Color *" value={p.breed} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], breed: e.target.value }; setDrafts({ ...drafts, [loft.id]: n }); }} />
                    <input style={s.input} placeholder="Ring / Mohar *" value={p.ring} onChange={(e) => { const n = [...list]; n[i] = { ...n[i], ring: e.target.value }; setDrafts({ ...drafts, [loft.id]: n }); }} />
                  </div>
                ))}
                <button style={s.greenBtn} onClick={() => lockMorningBirds(loft)}>🔒 Submit Birds & Get {count}-Digit OTP</button>
              </div>
            ) : (
              <div style={{ marginTop: '8px' }}>
                <div style={{ padding: '6px', background: '#fef9c3', borderRadius: '6px', fontSize: '12px', marginBottom: '6px' }}>
                  🔑 <strong>Your {count}-Bird OTP:</strong> <span style={{ fontSize: '15px', fontWeight: 'bold' }}>{loft.birdOtp}</span> (Required for each Baithak)
                </div>
                <input style={{ ...s.input, marginBottom: '6px' }} maxLength={count} placeholder={`Enter ${count}-Digit OTP to unlock Baithak buttons`} value={otpInput[loft.id] || ''} onChange={(e) => setOtpInput({ ...otpInput, [loft.id]: e.target.value })} />
                {loft.birds.map((time, i) => (
                  <div key={i} style={{ ...s.row, justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #e2e8f0', fontSize: '12px' }}>
                    <span><strong>#{i + 1}</strong> {loft.pigeonList?.[i]?.breed} ({loft.pigeonList?.[i]?.ring})</span>
                    {time ? <strong>🔒 {time} ({formatHrsMins(calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, time))})</strong>
                      : <button disabled={busy} style={{ ...s.greenBtn, padding: '3px 8px', fontSize: '11px' }} onClick={() => logBaithak(loft, i)}>📍 Log Baithak</button>}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
