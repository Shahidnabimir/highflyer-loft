import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { s } from './styles.js';
import { getTourneyStatus } from './tournamentUtils.js';
import OrganiserFields from './OrganiserFields.jsx';

const addDays = (dateStr, days) => {
  if (!dateStr || !dateStr.includes('-')) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

const toIstEndMs = (dateStr) => (dateStr ? new Date(`${dateStr}T23:59:59+05:30`).getTime() : 0);

const getOrdinal = (n) => {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  if (n % 10 === 1) return `${n}st`;
  if (n % 10 === 2) return `${n}nd`;
  if (n % 10 === 3) return `${n}rd`;
  return `${n}th`;
};

export default function TournamentForm({ user, initial, onSave, onCancel }) {
  const isEdit = Boolean(initial?.id);
  const authUser = user || getAuth().currentUser;
  const isAdmin = (authUser?.email || '').toLowerCase().trim() === 'zoho5780@gmail.com';
  const isClosedEdit = isEdit && !isAdmin && getTourneyStatus(initial).isRegClosed;

  const [form, setForm] = useState({
    name: initial?.name || '', underRules: initial?.underRules || '',
    organiser: initial?.organiser || '', phone: initial?.phone || '',
    organiser2: initial?.organiser2 || '', phone2: initial?.phone2 || '', partnerEmail: initial?.partnerEmail || '',
    organiser3: initial?.organiser3 || '', phone3: initial?.phone3 || '',
    totalBirds: initial?.totalBirds || initial?.birdsCount || 9,
    countedBirds: initial?.countedBirds || initial?.birdsCount || 7,
    feePerLoft: initial?.feePerLoft || '',
    regEndDate: initial?.regEndDate || '', matchDate: initial?.matchDate || '', matchEndDate: initial?.matchEndDate || '',
    releaseTime: initial?.releaseTime || '06:00', borderLine: initial?.borderLine || '07:00', endTime: initial?.endTime || '19:00',
    prize1: initial?.prize1 || '', prize2: initial?.prize2 || '', prize3: initial?.prize3 || '',
    extraPrizes: Array.isArray(initial?.extraPrizes) ? initial.extraPrizes : [],
    firstBahadurPrize: initial?.firstBahadurPrize || '', lastBahadurPrize: initial?.lastBahadurPrize || '',
    doubleStampFee: initial?.doubleStampFee || '',
    doubleStampPrize: initial?.doubleStampPrize || '',
  });

  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const minMatchDate = form.regEndDate && !isAdmin ? addDays(form.regEndDate, 10) : '';

  const handleAddExtraPrize = () => {
    if (form.extraPrizes.length >= 12) return;
    setForm({ ...form, extraPrizes: [...form.extraPrizes, ''] });
  };

  const handleExtraPrizeChange = (idx, val) => {
    const updated = [...form.extraPrizes];
    updated[idx] = val;
    setForm({ ...form, extraPrizes: updated });
  };

  const handleRemoveExtraPrize = (idx) => {
    setForm({ ...form, extraPrizes: form.extraPrizes.filter((_, i) => i !== idx) });
  };

  const handleRegDateChange = (e) => {
    const reg = e.target.value;
    const minStart = addDays(reg, 10);
    const nextStart = !form.matchDate || (!isAdmin && form.matchDate < minStart) ? minStart : form.matchDate;
    const nextEnd = !form.matchEndDate || form.matchEndDate < nextStart ? nextStart : form.matchEndDate;
    setForm({ ...form, regEndDate: reg, matchDate: nextStart, matchEndDate: nextEnd });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || typeof onSave !== 'function') return;
    if (isClosedEdit) return alert('Registration date has ended. Only Admin can edit this tournament.');
    if (!isAdmin && form.regEndDate && form.matchDate < addDays(form.regEndDate, 10)) {
      return alert(`Error: Match Start Date must be at least 10 days after Registration Last Date (on or after ${addDays(form.regEndDate, 10)}).`);
    }
    if (form.matchEndDate && form.matchEndDate < form.matchDate) {
      return alert('Error: Match End Date cannot be earlier than Match Start Date.');
    }
    setSaving(true);
    try {
      const tot = Math.max(1, Number(form.totalBirds) || 7);
      const cnt = Math.min(Math.max(1, Number(form.countedBirds) || tot), tot);
      const cleanedExtras = (form.extraPrizes || []).map((p) => String(p || '').trim()).filter(Boolean);

      await onSave({
        ...form, name: form.name.trim(), underRules: form.underRules.trim(),
        organiser: form.organiser.trim(), phone: form.phone.trim(),
        organiser2: form.organiser2.trim(), phone2: form.phone2.trim(), partnerEmail: form.partnerEmail.trim().toLowerCase(),
        organiser3: form.organiser3.trim(), phone3: form.phone3.trim(),
        prize1: form.prize1.trim(), prize2: form.prize2.trim(), prize3: form.prize3.trim(),
        extraPrizes: cleanedExtras,
        doubleStampFee: String(form.doubleStampFee || '').trim(),
        doubleStampPrize: String(form.doubleStampPrize || '').trim(),
        totalBirds: tot, countedBirds: cnt, birdsCount: tot,
        regEndMs: toIstEndMs(form.regEndDate),
        organizerUid: initial?.organizerUid || authUser?.uid || '',
        matchEndDate: form.matchEndDate || form.matchDate, lofts: initial?.lofts || [],
      });
    } finally { setSaving(false); }
  };



    if (isClosedEdit) {
    return (
      <div style={{ ...s.card, borderLeft: '5px solid #dc2626', color: '#991b1b', textAlign: 'center' }}>
        <strong>🔒 Tournament Locked:</strong> Registration ended on {initial.regEndDate}. Only Admin can edit or delete this tournament.
        <div style={{ marginTop: '10px' }}><button type="button" style={s.darkBtn} onClick={onCancel}>← Go Back</button></div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ ...s.card, color: '#0f172a', borderTop: '5px solid #065f46', marginBottom: '12px' }}>
      <h3 style={{ margin: '0 0 12px 0', fontSize: '18px', fontWeight: 900, color: '#065f46' }}>{isEdit ? '✏️ Edit Tournament Details' : '🏆 Organise New Tournament'}</h3>
      <div style={s.row}>
        <div><label style={s.label}>Tournament Name *</label><input style={s.input} value={form.name} onChange={set('name')} required /></div>
        <div><label style={s.label}>Under Rules (Association / Club) *</label><input style={s.input} value={form.underRules} onChange={set('underRules')} required /></div>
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
        <div><label style={s.label}>Registration Last Date *</label><input type="date" style={s.input} value={form.regEndDate} onChange={handleRegDateChange} required /></div>
      </div>
      <div style={s.row}>
        <div><label style={s.label}>Match Start Date (Min +10 Days) *</label><input type="date" min={minMatchDate} style={s.input} value={form.matchDate} onChange={(e) => setForm({ ...form, matchDate: e.target.value, matchEndDate: !form.matchEndDate || form.matchEndDate < e.target.value ? e.target.value : form.matchEndDate })} required /></div>
        <div><label style={s.label}>Match End Date *</label><input type="date" min={form.matchDate} style={s.input} value={form.matchEndDate} onChange={set('matchEndDate')} required /></div>
      </div>
      {form.regEndDate && !isAdmin && <div style={{ fontSize: '11.5px', color: '#0369a1', fontWeight: 700, marginBottom: '8px' }}>📅 10-Day Rule: With Registration closing on <strong>{form.regEndDate}</strong>, Match Start Date must be <strong>{minMatchDate}</strong> or later.</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '10px' }}>
        <div><label style={s.label}>Udaan Time *</label><input type="time" style={s.input} value={form.releaseTime} onChange={set('releaseTime')} required /></div>
        <div><label style={s.label}>Border Time *</label><input type="time" style={s.input} value={form.borderLine} onChange={set('borderLine')} required /></div>
        <div><label style={s.label}>Cut-off Time *</label><input type="time" style={s.input} value={form.endTime} onChange={set('endTime')} required /></div>
      </div>

      {/* Top 3 Prizes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '8px' }}>
        <input style={s.input} placeholder="1st Prize *" value={form.prize1} onChange={set('prize1')} required />
        <input style={s.input} placeholder="2nd Prize *" value={form.prize2} onChange={set('prize2')} required />
        <input style={s.input} placeholder="3rd Prize *" value={form.prize3} onChange={set('prize3')} required />
      </div>

      {/* Extra Positions (4th, 5th, 6th...) */}
      {form.extraPrizes.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '8px', marginBottom: '8px' }}>
          {form.extraPrizes.map((val, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
              <input
                style={s.input}
                placeholder={`${getOrdinal(idx + 4)} Prize`}
                value={val}
                onChange={(e) => handleExtraPrizeChange(idx, e.target.value)}
              />
              <button
                type="button"
                onClick={() => handleRemoveExtraPrize(idx)}
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontWeight: 900, cursor: 'pointer' }}
                title="Remove position"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {form.extraPrizes.length < 12 && (
        <div style={{ marginBottom: '10px' }}>
          <button
            type="button"
            onClick={handleAddExtraPrize}
            style={{ padding: '6px 12px', borderRadius: '8px', border: '1.5px dashed #059669', background: '#ecfdf5', color: '#065f46', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}
          >
            + Add {getOrdinal(form.extraPrizes.length + 4)} Position Prize
          </button>
        </div>
      )}

      <div style={{ ...s.row, marginBottom: '8px' }}>
        <input style={s.input} placeholder="1st Bahadur Prize (Optional)" value={form.firstBahadurPrize} onChange={set('firstBahadurPrize')} />
        <input style={s.input} placeholder="Last Bahadur Prize (Optional)" value={form.lastBahadurPrize} onChange={set('lastBahadurPrize')} />
      </div>

      {/* Separate Double Stamp (Do-Mohra) Prize Pool */}
      <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: '10px', padding: '10px', marginBottom: '10px' }}>
        <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#b45309', marginBottom: '6px' }}>
          🏅 Double Stamp (Do-Mohra) Separate Prize Pool — Last Bird to Land Wins
        </div>
        <div style={s.row}>
          <div>
            <label style={s.label}>Double Stamp Fee / Loft (₹)</label>
            <input type="number" min="0" style={s.input} placeholder="e.g. 500 (Optional)" value={form.doubleStampFee} onChange={set('doubleStampFee')} />
          </div>
          <div>
            <label style={s.label}>Double Stamp Total Prize (₹)</label>
            <input type="number" min="0" style={s.input} placeholder="Auto-calculated if blank" value={form.doubleStampPrize} onChange={set('doubleStampPrize')} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
        <button type="submit" disabled={saving} style={{ ...s.greenBtn, flex: 1 }}>{saving ? 'Saving...' : isEdit ? '💾 Update Tournament' : '✅ Create Tournament'}</button>
        {typeof onCancel === 'function' && <button type="button" style={{ ...s.darkBtn, width: 'auto', padding: '10px 16px' }} onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

