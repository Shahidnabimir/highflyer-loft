import React, { useState } from 'react';
import { getFirestore, collection, addDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { s } from './styles.js';

export default function TournamentForm({ existingTournament, onSaved, onCancel }) {
  const db = getFirestore();
  const user = getAuth().currentUser;
  const isEdit = Boolean(existingTournament?.id);

  const [form, setForm] = useState({
    name: existingTournament?.name || '',
    organiser: existingTournament?.organiser || '',
    underRules: existingTournament?.underRules || '',
    phone: existingTournament?.phone || '',
    totalBirds: existingTournament?.totalBirds || existingTournament?.birdsCount || 9,
    countedBirds: existingTournament?.countedBirds || existingTournament?.birdsCount || 7,
    feePerLoft: existingTournament?.feePerLoft || '',
    regEndDate: existingTournament?.regEndDate || '',
    matchDate: existingTournament?.matchDate || '',
    matchEndDate: existingTournament?.matchEndDate || '',
    releaseTime: existingTournament?.releaseTime || '06:00',
    borderLine: existingTournament?.borderLine || '07:00',
    endTime: existingTournament?.endTime || '19:00',
    prize1: existingTournament?.prize1 || '',
    prize2: existingTournament?.prize2 || '',
    prize3: existingTournament?.prize3 || '',
    firstBahadurPrize: existingTournament?.firstBahadurPrize || '',
    lastBahadurPrize: existingTournament?.lastBahadurPrize || '',
  });

  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleTotalBirdsChange = (e) => {
    const tot = Math.max(1, Math.min(25, Number(e.target.value) || 1));
    setForm((prev) => ({
      ...prev,
      totalBirds: tot,
      countedBirds: Math.min(Number(prev.countedBirds) || tot, tot),
    }));
  };

  const handleCountedBirdsChange = (e) => {
    const tot = Number(form.totalBirds) || 1;
    const cnt = Math.max(1, Math.min(tot, Number(e.target.value) || 1));
    setForm((prev) => ({ ...prev, countedBirds: cnt }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const totalBirdsNum = Number(form.totalBirds) || 7;
      const countedBirdsNum = Math.min(Number(form.countedBirds) || totalBirdsNum, totalBirdsNum);

      const payload = {
        ...form,
        name: form.name.trim(),
        organiser: form.organiser.trim(),
        underRules: form.underRules.trim(),
        phone: form.phone.trim(),
        totalBirds: totalBirdsNum,
        countedBirds: countedBirdsNum,
        birdsCount: totalBirdsNum,
        matchEndDate: form.matchEndDate || form.matchDate,
      };

      if (isEdit) {
        await updateDoc(doc(db, 'tournaments', existingTournament.id), payload);
      } else {
        await addDoc(collection(db, 'tournaments'), {
          ...payload,
          organizerUid: user?.uid || '',
          createdBy: user?.uid || '',
          lofts: [],
          createdAt: serverTimestamp(),
        });
      }
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      alert('Error saving tournament: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const skippedCount = Math.max(0, Number(form.totalBirds) - Number(form.countedBirds));

  return (
    <form onSubmit={handleSubmit} style={{ ...s.card, color: '#0f172a', borderTop: '5px solid #065f46' }}>
      <h3 style={{ margin: '0 0 12px 0', fontSize: '18px', fontWeight: 900, color: '#065f46' }}>
        {isEdit ? '✏️ Edit Tournament Details' : '🏆 Organise New Tournament'}
      </h3>

      <div style={s.row}>
        <div>
          <label style={s.label}>Tournament Name *</label>
          <input style={s.input} placeholder="e.g. Kashmir Cup 2026" value={form.name} onChange={set('name')} required />
        </div>
        <div>
          <label style={s.label}>Organiser Name *</label>
          <input style={s.input} placeholder="e.g. Tariq Ahmad / Club Name" value={form.organiser} onChange={set('organiser')} required />
        </div>
      </div>

      <div style={s.row}>
        <div>
          <label style={s.label}>Under Rules (Association / Federation Name) *</label>
          <input style={s.input} placeholder="e.g. Kashmir Pigeon Federation" value={form.underRules} onChange={set('underRules')} required />
        </div>
        <div>
          <label style={s.label}>Organiser Helpline Phone *</label>
          <input style={s.input} placeholder="e.g. 94190XXXXX" value={form.phone} onChange={set('phone')} required />
        </div>
      </div>

      <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '10px', marginBottom: '10px' }}>
        <div style={s.row}>
          <div>
            <label style={s.label}>Total Birds Released (e.g. 9) *</label>
            <input type="number" min="1" max="25" style={s.input} value={form.totalBirds} onChange={handleTotalBirdsChange} required />
          </div>
          <div>
            <label style={s.label}>Counted Birds (Max Time, e.g. 7) *</label>
            <input type="number" min="1" max={form.totalBirds || 25} style={s.input} value={form.countedBirds} onChange={handleCountedBirdsChange} required />
          </div>
        </div>
        <div style={{ fontSize: '11.5px', color: '#166534', fontWeight: 700, marginTop: '4px' }}>
          ℹ️ Out of <strong>{form.totalBirds}</strong> birds released, top <strong>{form.countedBirds}</strong> longest-flying birds are counted
          {skippedCount > 0 ? ` (earliest ${skippedCount} bird${skippedCount > 1 ? 's' : ''} automatically skipped).` : ' (all birds counted).'}
        </div>
      </div>

      <div style={s.row}>
        <div>
          <label style={s.label}>Entry Fee Per Loft (₹) *</label>
          <input style={s.input} placeholder="e.g. 2000" value={form.feePerLoft} onChange={set('feePerLoft')} required />
        </div>
        <div>
          <label style={s.label}>Registration Last Date *</label>
          <input type="date" style={s.input} value={form.regEndDate} onChange={set('regEndDate')} required />
        </div>
      </div>

      <div style={s.row}>
        <div>
          <label style={s.label}>Match Start Date *</label>
          <input type="date" style={s.input} value={form.matchDate} onChange={set('matchDate')} required />
        </div>
        <div>
          <label style={s.label}>Match End Date *</label>
          <input type="date" min={form.matchDate} style={s.input} value={form.matchEndDate} onChange={set('matchEndDate')} required />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '10px' }}>
        <div>
          <label style={s.label}>Udaan Time *</label>
          <input type="time" style={s.input} value={form.releaseTime} onChange={set('releaseTime')} required />
        </div>
        <div>
          <label style={s.label}>Border Time *</label>
          <input type="time" style={s.input} value={form.borderLine} onChange={set('borderLine')} required />
        </div>
        <div>
          <label style={s.label}>Cut-off Time *</label>
          <input type="time" style={s.input} value={form.endTime} onChange={set('endTime')} required />
        </div>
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
        <button type="submit" disabled={saving} style={{ ...s.greenBtn, flex: 1 }}>
          {saving ? 'Saving...' : isEdit ? '💾 Update Tournament' : '✅ Create Tournament'}
        </button>
        {typeof onCancel === 'function' && (
          <button type="button" style={{ ...s.darkBtn, width: 'auto', padding: '10px 16px' }} onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
