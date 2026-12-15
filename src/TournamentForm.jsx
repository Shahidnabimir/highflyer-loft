import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { s } from './styles.js';

function addDays(dateStr, days) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function TournamentForm({ user, initial, onSave, onCancel }) {
  const authUser = user || getAuth().currentUser;
  const [f, setF] = useState(initial || {
    name: '', organiser: authUser?.displayName || '', phone: '',
    organiser2: '', phone2: '', partnerEmail: '',
    organiser3: '', phone3: '',
    feePerLoft: '', regEndDate: '', matchDate: '', matchEndDate: '',
    releaseTime: '05:30', borderLine: '07:00', endTime: '18:00', birdsCount: 7,
    firstBahadurPrize: '', lastBahadurPrize: '', prize1: '', prize2: '', prize3: ''
  });

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const minStart = addDays(f.regEndDate, 10);

  const submit = (e) => {
    e.preventDefault();
    if (!f.name || !f.regEndDate || !f.matchDate) return alert('Fill required fields');
    if (f.matchDate < minStart) return alert(`Tournament Start Date must be at least 10 days after Reg End Date (Earliest: ${minStart}).`);
    const finalEnd = f.matchEndDate && f.matchEndDate >= f.matchDate ? f.matchEndDate : f.matchDate;
    const regEndMs = new Date(`${f.regEndDate}T23:59:59`).getTime();
    onSave({
      ...f,
      partnerEmail: (f.partnerEmail || '').trim().toLowerCase(),
      matchEndDate: finalEnd,
      birdsCount: Number(f.birdsCount) || 7,
      organizerUid: initial?.organizerUid || authUser?.uid,
      regEndMs,
      lofts: initial?.lofts || [],
      auditLogs: initial?.auditLogs || []
    });
  };

  return (
    <form onSubmit={submit} style={s.card}>
      <h3>{initial ? 'Edit Tournament' : 'New Tournament (10-Day Reg Lock)'}</h3>
      <div style={s.row}>
        <input style={s.input} placeholder="Tournament Name *" value={f.name} onChange={set('name')} required />
        <input style={s.input} placeholder="Entry Fee per Loft (e.g. ₹2,000) *" value={f.feePerLoft || ''} onChange={set('feePerLoft')} required />
      </div>
      <div style={s.row}>
        <input style={s.input} placeholder="Organiser 1 Name (Visible) *" value={f.organiser} onChange={set('organiser')} required />
        <input style={s.input} placeholder="Organiser 1 Phone (Visible) *" value={f.phone} onChange={set('phone')} required />
      </div>
      <div style={s.row}>
        <input style={s.input} placeholder="2nd Partner Name (Visible)" value={f.organiser2 || ''} onChange={set('organiser2')} />
        <input style={s.input} placeholder="2nd Partner Phone (Visible)" value={f.phone2 || ''} onChange={set('phone2')} />
      </div>
      <div style={s.row}>
        <input type="email" style={s.input} placeholder="2nd Partner Gmail (Grants Co-Organiser & Munsif Portal Access)" value={f.partnerEmail || ''} onChange={set('partnerEmail')} />
      </div>
      <div style={s.row}>
        <input style={s.input} placeholder="Organiser 3 Name (Committee Record)" value={f.organiser3 || ''} onChange={set('organiser3')} />
        <input style={s.input} placeholder="Organiser 3 Phone (Committee Record)" value={f.phone3 || ''} onChange={set('phone3')} />
      </div>
      <div style={s.row}>
        <div style={s.col}><label style={s.label}>Reg End Date *</label><input type="date" style={s.input} value={f.regEndDate} onChange={set('regEndDate')} required /></div>
        <div style={s.col}><label style={s.label}>Start Date (Min +10d) *</label><input type="date" min={minStart} style={s.input} value={f.matchDate} onChange={set('matchDate')} required /></div>
        <div style={s.col}><label style={s.label}>End Date (Range) *</label><input type="date" min={f.matchDate || minStart} style={s.input} value={f.matchEndDate} onChange={set('matchEndDate')} required /></div>
      </div>
      <div style={s.row}>
        <div style={s.col}><label style={s.label}>Udaan Time</label><input type="time" style={s.input} value={f.releaseTime} onChange={set('releaseTime')} /></div>
        <div style={s.col}><label style={s.label}>Border Line</label><input type="time" style={s.input} value={f.borderLine} onChange={set('borderLine')} /></div>
        <div style={s.col}><label style={s.label}>Cut-Off Time</label><input type="time" style={s.input} value={f.endTime} onChange={set('endTime')} /></div>
        <div style={s.col}><label style={s.label}>Birds</label><input type="number" style={s.input} value={f.birdsCount} onChange={set('birdsCount')} /></div>
      </div>
      <div style={s.row}>
        <input style={s.input} placeholder="1st Bahadur Pigeon Prize" value={f.firstBahadurPrize ?? f.bahadurPigeon ?? ''} onChange={set('firstBahadurPrize')} />
        <input style={s.input} placeholder="Last Bahadur Pigeon Prize" value={f.lastBahadurPrize ?? ''} onChange={set('lastBahadurPrize')} />
      </div>
      <div style={s.row}>
        <input style={s.input} placeholder="1st Prize" value={f.prize1} onChange={set('prize1')} />
        <input style={s.input} placeholder="2nd Prize" value={f.prize2} onChange={set('prize2')} />
        <input style={s.input} placeholder="3rd Prize" value={f.prize3} onChange={set('prize3')} />
      </div>
      <div style={s.row}>
        <button type="submit" style={s.greenBtn}>{initial ? 'Save Changes' : 'Create Tournament'}</button>
        <button type="button" style={s.logoutBtn} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
