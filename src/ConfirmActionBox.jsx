import React, { useState } from 'react';
import { s } from './styles.js';

export default function ConfirmActionBox({ pending, onConfirm, onCancel }) {
  const [agreed, setAgreed] = useState(false);
  if (!pending) return null;

  return (
    <div style={{ marginTop: '10px', padding: '10px', background: '#fffbeb', border: '2px solid #f59e0b', borderRadius: '8px', fontSize: '12px', color: '#78350f' }}>
      <div style={{ fontWeight: 800, marginBottom: '4px' }}>⚠️ Selected Action: {pending.label}</div>
      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 700, margin: '6px 0' }}>
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>I agree & confirm this record is accurate.</span>
      </label>
      <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
        <button type="button" disabled={!agreed} style={{ ...s.greenBtn, flex: 1, opacity: agreed ? 1 : 0.45 }} onClick={() => { setAgreed(false); onConfirm(); }}>
          💾 Save & Lock Entry
        </button>
        <button type="button" style={{ ...s.logoutBtn, padding: '6px 12px', fontSize: '11px' }} onClick={() => { setAgreed(false); onCancel(); }}>
          ✕ Cancel
        </button>
      </div>
    </div>
  );
}
