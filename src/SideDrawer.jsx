import React from 'react';
import { s } from './styles.js';

export default function SideDrawer({ open, onClose, user, userProfile, mainTab, setMainTab, onLogout }) {
  if (!open) return null;
  const daysLeft = userProfile?.subscriptionExpiryMs
    ? Math.max(0, Math.ceil((userProfile.subscriptionExpiryMs - Date.now()) / 86400000))
    : 365;

  const navItems = [
    { id: 'breeding', label: '🕊️ Breeding & Pedigree' },
    { id: 'flying', label: '⏱️ Flying Tracker (500+)' },
    { id: 'tournament', label: '🏆 Live Tournaments' },
    ...(userProfile?.role === 'admin' ? [{ id: 'admin', label: '🛡️ Admin Panel' }] : [])
  ];

  const go = (id) => { setMainTab(id); onClose(); };
  const copyId = () => { navigator.clipboard?.writeText(user?.email || user?.uid || ''); alert('Copied User ID for Munsif assignment!'); };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 999, display: 'flex' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '275px', maxWidth: '82vw', background: '#fff', height: '100%', display: 'flex', flexDirection: 'column', padding: '16px', boxSizing: 'border-box' }}>
        <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
          <strong style={{ fontSize: '16px', color: '#1e3a8a' }}>🕊️ High-Flyer Loft</strong>
          <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', marginTop: '12px', fontSize: '12px' }}>
          <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{user?.displayName || userProfile?.name || 'Loft Flyer'}</div>
          <div style={{ color: '#475569', wordBreak: 'break-all' }}>{user?.email}</div>
          <div style={{ marginTop: '4px', color: '#15803d', fontWeight: 'bold' }}>Plan: Active ({daysLeft} days left)</div>
          <button onClick={copyId} style={{ ...s.darkBtn, marginTop: '6px', padding: '4px 8px', fontSize: '11px', width: '100%' }}>📋 Copy My Munsif User ID</button>
        </div>

        <div style={{ marginTop: '14px', fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>NAVIGATION</div>
        {navItems.map((n) => (
          <button key={n.id} onClick={() => go(n.id)} style={{ textAlign: 'left', padding: '10px', marginTop: '4px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', background: mainTab === n.id ? '#16a34a' : '#f1f5f9', color: mainTab === n.id ? '#fff' : '#1e293b' }}>
            {n.label}
          </button>
        ))}

        <div style={{ marginTop: '14px', fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>CONTEXTUAL TOOLS</div>
        <button onClick={() => { onClose(); window.print(); }} style={{ ...s.darkBtn, marginTop: '6px', fontSize: '12px', textAlign: 'left' }}>🖨️ Print Current Screen / Sheet</button>

        <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
          <button onClick={onLogout} style={{ ...s.logoutBtn, width: '100%', padding: '10px', fontWeight: 'bold' }}>🚪 Logout</button>
        </div>
      </div>
    </div>
  );
}
