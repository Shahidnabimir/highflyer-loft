
import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus } from './tournamentUtils.js';

export default function TournamentControls({ tournament, isOwner }) {
  const db = getFirestore();
  const count = Number(tournament.birdsCount) || 7;
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ serialNo: '', loftName: '', fatherName: '', ustad: '', phone: '', lat: '', lng: '', feeReceipt: '', payStatus: 'PAID' });
  const { isRegClosed } = getTourneyStatus(tournament);

  if (!isOwner || isRegClosed) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const grabGps = () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setF({ ...f, lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) }),
      () => alert('Enable location permission to capture loft GPS.')
    );
  };

  const saveLoft = async (e) => {
    e.preventDefault();
    const emptyPigeons = Array.from({ length: count }, () => ({ breed: '', ring: '' }));
    const newLoft = {
      id: Date.now().toString(), ...f, munsif: '',
      pigeonList: emptyPigeons, birds: Array(count).fill(''), gpsChecks: Array(count).fill(null), totalMinutes: 0
    };
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: [...(tournament.lofts || []), newLoft] });
    setF({ serialNo: '', loftName: '', fatherName: '', ustad: '', phone: '', lat: '', lng: '', feeReceipt: '', payStatus: 'PAID' });
    setOpen(false);
  };

  return (
    <div style={s.card}>
      <button style={open ? s.logoutBtn : s.greenBtn} onClick={() => setOpen(!open)}>{open ? 'Close Form' : '+ Add Loft Registration'}</button>
      {open && (
        <form onSubmit={saveLoft} style={{ marginTop: '12px' }}>
          <div style={{ background: '#1e3a8a', color: '#fff', padding: '6px 10px', fontWeight: 'bold', fontSize: '12px' }}>1. PARTICIPANT & LOFT GPS DETAILS</div>
          <div style={s.row}>
            <input style={s.input} placeholder="Form / Serial No." value={f.serialNo} onChange={set('serialNo')} />
            <input style={s.input} placeholder="Loft / Owner Name *" value={f.loftName} onChange={set('loftName')} required />
            <input style={s.input} placeholder="Father's Name" value={f.fatherName} onChange={set('fatherName')} />
          </div>
          <div style={s.row}>
            <input style={s.input} placeholder="Ustad / Khaleefa / Club *" value={f.ustad} onChange={set('ustad')} required />
            <input style={s.input} placeholder="Mobile / WhatsApp *" value={f.phone} onChange={set('phone')} required />
          </div>
          <div style={s.row}>
            <input style={s.input} placeholder="Loft Latitude *" value={f.lat} onChange={set('lat')} required />
            <input style={s.input} placeholder="Loft Longitude *" value={f.lng} onChange={set('lng')} required />
            <button type="button" style={s.darkBtn} onClick={grabGps}>📍 Capture GPS</button>
          </div>
          <div style={s.row}>
            <input style={s.input} placeholder="Fee Amount & Receipt No." value={f.feeReceipt} onChange={set('feeReceipt')} />
            <select style={s.input} value={f.payStatus} onChange={set('payStatus')}><option value="PAID">PAID</option><option value="PENDING">PENDING</option></select>
          </div>
          <p style={{ fontSize: '11px', color: '#475569', margin: '6px 0' }}>* {count} numbered pigeon rows & Munsif field will print blank so they can be submitted 1 day before match day.</p>
          <button type="submit" style={s.greenBtn}>Save & Generate Printable Form</button>
        </form>
      )}
    </div>
  );
}
