import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus } from './tournamentUtils.js';
import { printEntrySheet } from './printEntrySheet.js';

export default function TournamentControls({ tournament, isOwner }) {
  const db = getFirestore();
  const totalBirds = Number(tournament.totalBirds || tournament.birdsCount) || 7;
  const countedBirds = Math.min(Number(tournament.countedBirds) || totalBirds, totalBirds);
  const fixedFee = String(tournament.feePerLoft || '0').trim();
  const existing = tournament.lofts || [];
  const nextNum = existing.reduce((max, l) => Math.max(max, Number(l.serialNo) || 0), existing.length) + 1;
  const autoSerial = String(nextNum).padStart(2, '0');

  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ loftName: '', district: '', ustad: '', phone: '', lat: '', lng: '', payStatus: 'PAID' });
  const { isRegClosed } = getTourneyStatus(tournament);

  if (!isOwner || isRegClosed) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const saveLoft = async (e) => {
    e.preventDefault();
    try {
      const emptyPigeons = Array.from({ length: totalBirds }, () => ({ breed: '', ring: '' }));
      const regDate = new Date().toISOString().slice(0, 10);
      const newLoft = {
        id: Date.now().toString(),
        serialNo: autoSerial,
        regDate,
        ...f,
        feeAmount: fixedFee,
        feeReceipt: fixedFee,
        munsif: '',
        pigeonList: emptyPigeons,
        birds: Array(totalBirds).fill(''),
        gpsChecks: Array(totalBirds).fill(null),
        totalMinutes: 0,
      };
      await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: [...existing, newLoft] });
      setOpen(false);
      printEntrySheet(newLoft, tournament);
      setF({ loftName: '', district: '', ustad: '', phone: '', lat: '', lng: '', payStatus: 'PAID' });
    } catch (err) {
      alert('Could not save loft: ' + err.message);
    }
  };

  return (
    <div style={{ ...s.card, padding: '12px', color: '#0f172a', borderLeft: '4px solid #16a34a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <div>
          <strong style={{ fontSize: '14px', color: '#0f172a' }}>➕ Loft Registration</strong>
          <div style={{ fontSize: '11px', color: '#64748b' }}>
            Fixed Fee: <strong>{fixedFee}</strong> • Birds: <strong>{totalBirds} Total (Best {countedBirds} Counted)</strong>
          </div>
        </div>
        <button
          type="button"
          style={open
            ? { padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f1f5f9', color: '#0f172a', fontWeight: 700, fontSize: '12px', cursor: 'pointer' }
            : { ...s.greenBtn, width: 'auto', padding: '8px 14px', fontSize: '12px' }}
          onClick={() => setOpen(!open)}
        >
          {open ? '✕ Close Form' : `+ Add Loft (Form #${autoSerial})`}
        </button>
      </div>

      {open && (
        <form onSubmit={saveLoft} style={{ marginTop: '12px', borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
          <div style={{ background: '#065f46', color: '#fff', padding: '7px 10px', borderRadius: '6px', fontWeight: 800, fontSize: '12px', marginBottom: '8px' }}>
            1. PARTICIPANT &amp; LOFT GPS REGISTRATION DETAILS (FORM #{autoSerial})
          </div>
          <div style={s.row}>
            <input style={s.input} placeholder="Participant / Loft Name *" value={f.loftName} onChange={set('loftName')} required />
            <input style={s.input} placeholder="Ustad / Club Affiliation *" value={f.ustad} onChange={set('ustad')} required />
          </div>
          <div style={s.row}>
            <input style={s.input} placeholder="District *" value={f.district} onChange={set('district')} required />
            <input style={s.input} placeholder="Contact Mobile *" value={f.phone} onChange={set('phone')} required />
          </div>
          <div style={s.row}>
            <input style={s.input} placeholder="Loft GPS Latitude (e.g. 33.931200) *" value={f.lat} onChange={set('lat')} required />
            <input style={s.input} placeholder="Loft GPS Longitude (e.g. 75.114500) *" value={f.lng} onChange={set('lng')} required />
          </div>
          <div style={s.row}>
            <input style={{ ...s.input, background: '#f1f5f9', fontWeight: 700, color: '#065f46' }} value={`Fixed Fee: ${fixedFee}`} readOnly />
            <select style={s.input} value={f.payStatus} onChange={set('payStatus')}>
              <option value="PAID">PAID (✓ Paid)</option>
              <option value="PENDING">PENDING</option>
            </select>
          </div>
          <button type="submit" style={{ ...s.greenBtn, marginTop: '8px' }}>Save &amp; Print Official Form #{autoSerial}</button>
        </form>
      )}
    </div>
  );
}
