import React from 'react';
import { s } from './styles.js';

export default function OrganiserFields({ form, set }) {
  return (
    <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '12px', marginBottom: '12px' }}>
      <div style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
        👥 Tournament Organisers (1 &amp; 2 Visible • Organiser 2 Gmail Gets Full Co-Host Access)
      </div>

      <div style={s.row}>
        <div>
          <label style={s.label}>1st Organiser Name (Visible) *</label>
          <input style={s.input} placeholder="Primary Organiser Name" value={form.organiser} onChange={set('organiser')} required />
        </div>
        <div>
          <label style={s.label}>1st Organiser Phone *</label>
          <input style={s.input} placeholder="e.g. 94190XXXXX" value={form.phone} onChange={set('phone')} required />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px', marginBottom: '8px' }}>
        <div>
          <label style={s.label}>2nd Organiser Name (Visible) *</label>
          <input style={s.input} placeholder="Co-Organiser Name" value={form.organiser2} onChange={set('organiser2')} required />
        </div>
        <div>
          <label style={s.label}>2nd Organiser Phone *</label>
          <input style={s.input} placeholder="e.g. 7006XXXXXX" value={form.phone2} onChange={set('phone2')} required />
        </div>
        <div>
          <label style={s.label}>2nd Organiser Gmail (Access) *</label>
          <input type="email" style={s.input} placeholder="coorganiser@gmail.com" value={form.partnerEmail} onChange={set('partnerEmail')} required />
        </div>
      </div>

      <div style={s.row}>
        <div>
          <label style={s.label}>3rd Organiser Name (Committee Record)</label>
          <input style={s.input} placeholder="3rd Organiser Name (Optional)" value={form.organiser3} onChange={set('organiser3')} />
        </div>
        <div>
          <label style={s.label}>3rd Organiser Phone</label>
          <input style={s.input} placeholder="3rd Organiser Phone (Optional)" value={form.phone3} onChange={set('phone3')} />
        </div>
      </div>
    </div>
  );
}
