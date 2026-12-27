import React, { useState } from 'react';
import { s } from './styles.js';
import OrganiserFields from './OrganiserFields.jsx';

export default function TournamentForm({ user, initial, onSave, onCancel }) {
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState({
    name: initial?.name || '',
    underRules: initial?.underRules || '',
    organiser: initial?.organiser || '',
    phone: initial?.phone || '',
    organiser2: initial?.organiser2 || '',
    phone2: initial?.phone2 || '',
    partnerEmail: initial?.partnerEmail || '',
    organiser3: initial?.organiser3 || '',
    phone3: initial?.phone3 || '',
    totalBirds: initial?.totalBirds || initial?.birdsCount || 9,
    countedBirds: initial?.countedBirds || initial?.birdsCount || 7,
    feePerLoft: initial?.feePerLoft || '',
    regEndDate: initial?.regEndDate || '',
    matchDate: initial?.matchDate || '',
    matchEndDate: initial?.matchEndDate || '',
    releaseTime: initial?.releaseTime || '06:00',
    borderLine: initial?.borderLine || '07:00',
    endTime: initial?.endTime || '19:00',
    prize1: initial?.prize1 || '',
    prize2: initial?.prize2 || '',
    prize3: initial?.prize3 || '',
    firstBahadurPrize: initial?.firstBahadurPrize || '',
    lastBahadurPrize: initial?.lastBahadurPrize || '',
  });

  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || typeof onSave !== 'function') return;
    setSaving(true);
    try {
      const tot = Math.max(1, Number(form.totalBirds) || 7);
      const cnt = Math.min(Math.max(1, Number(form.countedBirds) || tot), tot);
      await onSave({
        ...form,
        name: form.name.trim(),
        underRules: form.underRules.trim(),
        organiser: form.organiser.trim(),
        phone: form.phone.trim(),
        organiser2: form.organiser2.trim(),
        phone2: form.phone2.trim(),
        partnerEmail: form.partnerEmail.trim().toLowerCase(),
        organiser3: form.organiser3.trim(),
        phone3: form.phone3.trim(),
        totalBirds: tot,
        countedBirds: cnt,
        birdsCount: tot,
        organizerUid: initial?.organizerUid || user?.uid || '',
        matchEndDate: form.matchEndDate || form.matchDate,
        lofts: initial?.lofts || [],
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ ...s.card, color: '#0f172a', borderTop: '5px solid #065f46', marginBottom: '12px' }}>
      <h3 style={{ margin: '0 0 12px 0', fontSize: '18px', fontWeight: 900, color: '#065f46' }}>
        {isEdit ? '✏️ Edit Tournament Details' : '🏆 Organise New Tournament'}
      </h3>

      <div style={s.row}>
        <div><label style={s.label}>Tournament Name *</label><input style={s.input} value={form.name} onChange={set('name')} required /></div>
        <div><label style={s.label}>Under Rules (Association / Club) *</label><input style={s.input} placeholder="e.g. Kashmir Pigeon Federation" value={form.underRules} onChange={set('underRules')} required /></div>
      </div>

      <OrganiserFields form={form} set={set} />

      <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '10px', padding: '10px', marginBottom: '10px' }}>
        <div style={s.row}>
          <div><label style={s.label}>Total Birds Released (e.g. 9) *</label><input type="number" min="1" max="25" style={s.input} value={form.totalBirds} onChange={(e) => { const t = Math.max(1, Number(e.target.value) || 1); setForm({ ...form, totalBirds: t, countedBirds: Math.min(form.countedBirds, t) }); }} required /></div>
          <div><label style={s.label}>Counted Birds (Max Time, e.g. 7) *</label><input type="number" min="1" max={form.totalBirds} style={s.input} value={form.countedBirds} onChange={(e) => setForm({ ...form, countedBirds: Math.min(form.totalBirds, Math.max(1, Number(e.target.value) || 1)) })} required /></div>
        </div>
      </div>

      <div style={s.row}>
        <div><label style={s.label}>Total Fee / Loft (₹) *</label><input style={s.input} value={form.feePerLoft} onChange={set('feePerLoft')} required /></div>
        <div><label style={s.label}>Registration Last Date *</label><input type="date" style={s.input} value={form.regEndDate} onChange={set('regEndDate')} required /></div>
      </div>

      <div style={s.row}>
        <div><label style={s.label}>Match Start Date *</label><input type="date" style={s.input} value={form.matchDate} onChange={set('matchDate')} required /></div>
        <div><label style={s.label}>Match End Date *</label><input type="date" min={form.matchDate} style={s.input} value={form.matchEndDate} onChange={set('matchEndDate')} required /></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '10px' }}>
        <div><label style={s.label}>Udaan Time *</label><input type="time" style={s.input} value={form.releaseTime} onChange={set('releaseTime')} required /></div>
        <div><label style={s.label}>Border Time *</label><input type="time" style={s.input} value={form.borderLine} onChange={set('borderLine')} required /></div>
        <div><label style={s.label}>Cut-off Time *</label><input type="time" style={s.input} value={form.endTime} onChange={set('endTime')} required /></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '10px' }}>
        <input style={s.input} placeholder="1st Prize *" value={form.prize1} onChange={set('prize1')} required />
        <input style={s.input} placeholder="2nd Prize *" value={form.prize2} onChange={set('prize2')} required />
        <input style={s.input} placeholder="3rd Prize *" value={form.prize3} onChange={set('prize3')} required />
      </div>

      <div style={s.row}>
        <input style={s.input} placeholder="1st Bahadur Prize (Optional)" value={form.firstBahadurPrize} onChange={set('firstBahadurPrize')} />
        <input style={s.input} placeholder="Last Bahadur Prize (Optional)" value={form.lastBahadurPrize} onChange={set('lastBahadurPrize')} />
      </div>

      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
        <button type="submit" disabled={saving} style={{ ...s.greenBtn, flex: 1 }}>{saving ? 'Saving...' : isEdit ? '💾 Update Tournament' : '✅ Create Tournament'}</button>
        {typeof onCancel === 'function' && <button type="button" style={{ ...s.darkBtn, width: 'auto', padding: '10px 16px' }} onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
