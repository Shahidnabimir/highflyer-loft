import React, { useState } from 'react';
import { s } from './styles.js';

const BUSINESS_INFO = {
  legalName: 'High-Flyer Loft Pro',
  address: 'Tral, Pulwama, Jammu & Kashmir - 192123, India',
  email: 'zoho5780@gmail.com',
  phone: '+91-XXXXXXXXXX',
  website: 'https://highflyer-loft.vercel.app/'
};

export default function SideDrawer({ open, onClose, user, userProfile, mainTab, setMainTab, onLogout }) {
  const [activePolicy, setActivePolicy] = useState(null);

  if (!open) return null;

  const daysLeft = userProfile?.subscriptionExpiryMs
    ? Math.max(0, Math.ceil((userProfile.subscriptionExpiryMs - Date.now()) / 86400000))
    : 180;

  const navItems = [
    { id: 'breeding', label: '🕊️ Breeding & Pedigree' },
    { id: 'flying', label: '⏱️ Flying Tracker (500+)' },
    { id: 'tournament', label: '🏆 Live Tournaments' },
    ...(userProfile?.role === 'admin' ? [{ id: 'admin', label: '🛡️ Admin Panel' }] : [])
  ];

  const legalItems = [
    { id: 'contact', label: '📞 Contact Us' },
    { id: 'privacy', label: '🔒 Privacy Policy' },
    { id: 'terms', label: '📜 Terms & Conditions' },
    { id: 'refund', label: '💸 Refund & Cancellation' },
    { id: 'shipping', label: '📦 Shipping & Delivery Policy' }
  ];

  const go = (id) => {
    setActivePolicy(null);
    setMainTab(id);
    onClose();
  };

  const copyId = () => {
    navigator.clipboard?.writeText(user?.email || user?.uid || '');
    alert('Copied User ID for Munsif assignment!');
  };

  const confirmLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      onClose();
      onLogout();
    }
  };

  const renderPolicyContent = () => {
    switch (activePolicy) {
      case 'contact':
        return (
          <div>
            <h3 style={{ marginTop: 0, color: '#064e3b' }}>Contact Us</h3>
            <p>For billing, subscription support, tournament queries, or account assistance, reach out to us below:</p>
            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', lineHeight: '1.6' }}>
              <div><strong>Legal Entity Name:</strong> {BUSINESS_INFO.legalName}</div>
              <div><strong>Registered Address:</strong> {BUSINESS_INFO.address}</div>
              <div><strong>Support Email:</strong> {BUSINESS_INFO.email}</div>
              <div><strong>Support Phone:</strong> {BUSINESS_INFO.phone}</div>
              <div><strong>Website:</strong> {BUSINESS_INFO.website}</div>
              <div><strong>Support Hours:</strong> Mon – Sat, 10:00 AM – 6:00 PM IST</div>
            </div>
          </div>
        );

      case 'privacy':
        return (
          <div>
            <h3 style={{ marginTop: 0, color: '#064e3b' }}>Privacy Policy</h3>
            <p><strong>Effective Date:</strong> December 2026</p>
            <p><strong>1. Information We Collect:</strong> {BUSINESS_INFO.legalName} collects basic account details including name, email, phone number, loft records, breeding pedigrees, and flight logs.</p>
            <p><strong>2. Payment Security:</strong> Online payments are processed securely via PhonePe Payment Gateway. We never store card numbers, UPI PINs, or banking passwords.</p>
            <p><strong>3. Data Usage:</strong> Data is used strictly to manage loft records, verify tournament participation, and maintain subscriptions. We never sell user data.</p>
            <p><strong>4. Contact:</strong> For data requests, email <strong>{BUSINESS_INFO.email}</strong>.</p>
          </div>
        );

      case 'terms':
        return (
          <div>
            <h3 style={{ marginTop: 0, color: '#064e3b' }}>Terms & Conditions</h3>
            <p><strong>1. Acceptance:</strong> By using {BUSINESS_INFO.legalName} ({BUSINESS_INFO.website}), you agree to these Terms & Conditions.</p>
            <p><strong>2. Services & Pricing:</strong> We provide digital loft management, pedigree tracking, flight timers, and live tournament tools. All fees are listed in <strong>Indian Rupees (INR ₹)</strong>.</p>
            <p><strong>3. User Conduct:</strong> Users and organisers must enter accurate loft and flight timing records. Manipulation of logs may result in account suspension.</p>
            <p><strong>4. Governing Law:</strong> Governed by the laws of India, with jurisdiction in Jammu & Kashmir.</p>
          </div>
        );

      case 'refund':
        return (
          <div>
            <h3 style={{ marginTop: 0, color: '#064e3b' }}>Refund & Cancellation Policy</h3>
            <p><strong>1. Cancellations:</strong> Because digital loft access and organiser privileges activate immediately upon payment, active plans are non-cancellable once activated.</p>
            <p><strong>2. Refund Eligibility:</strong> Refunds are issued only for duplicate payments, accidental double billing, or technical failure where access was not activated within 24 hours.</p>
            <p><strong>3. Timeline:</strong> Email <strong>{BUSINESS_INFO.email}</strong> with your transaction ID within 7 days. Approved refunds are credited to the original payment method within <strong>5–7 business days</strong>.</p>
          </div>
        );

      case 'shipping':
        return (
          <div>
            <h3 style={{ marginTop: 0, color: '#064e3b' }}>Shipping & Delivery Policy</h3>
            <p><strong>1. Digital Delivery:</strong> {BUSINESS_INFO.legalName} provides digital software services only. <strong>No physical goods are shipped.</strong></p>
            <p><strong>2. Activation Time:</strong> Upon successful PhonePe payment confirmation, subscription or organiser access is activated <strong>instantly (within 5–15 minutes)</strong>.</p>
            <p><strong>3. Support:</strong> Check your active plan inside the Side Drawer. If not updated within 1 hour, email <strong>{BUSINESS_INFO.email}</strong>.</p>
          </div>
        );

      default:
        return null;
    }
  };


  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 999, display: 'flex' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '275px', maxWidth: '82vw', background: '#fff', height: '100%', display: 'flex', flexDirection: 'column', padding: '16px', boxSizing: 'border-box', overflowY: 'auto' }}>
        <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
          <strong style={{ fontSize: '16px', color: '#064e3b' }}>🕊️ High-Flyer Loft</strong>
          <button type="button" onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', marginTop: '12px', fontSize: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{user?.displayName || userProfile?.name || 'Loft Flyer'}</div>
          <div style={{ color: '#475569', wordBreak: 'break-all' }}>{user?.email}</div>
          <div style={{ marginTop: '4px', color: '#15803d', fontWeight: 'bold' }}>Plan: Active ({daysLeft} days left)</div>
          <button type="button" onClick={copyId} style={{ ...s.darkBtn, marginTop: '6px', padding: '5px 8px', fontSize: '11px', width: '100%' }}>📋 Copy My Munsif User ID</button>
        </div>

        <div style={{ marginTop: '14px', fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>NAVIGATION</div>
        {navItems.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => go(n.id)}
            style={{ textAlign: 'left', padding: '10px', marginTop: '4px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', background: mainTab === n.id ? '#16a34a' : '#f1f5f9', color: mainTab === n.id ? '#fff' : '#1e293b' }}
          >
            {n.label}
          </button>
        ))}

        <div style={{ marginTop: '16px', fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>LEGAL & SUPPORT</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
          {legalItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePolicy(item.id)}
              style={{ textAlign: 'left', padding: '8px 10px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#334155', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
          <button
            type="button"
            onClick={confirmLogout}
            style={{ width: '100%', padding: '11px', borderRadius: '8px', border: '1.5px solid #dc2626', background: '#fef2f2', color: '#dc2626', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}
          >
            🚪 Logout Account
          </button>
        </div>
      </div>

      {activePolicy && (
        <div
          onClick={(e) => { e.stopPropagation(); setActivePolicy(null); }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: '12px', maxWidth: '520px', width: '100%', maxHeight: '82vh', overflowY: 'auto', padding: '20px', fontSize: '13px', color: '#1e293b', lineHeight: '1.55', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}
          >
            {renderPolicyContent()}
            <button
              type="button"
              onClick={() => setActivePolicy(null)}
              style={{ marginTop: '16px', width: '100%', padding: '10px', borderRadius: '8px', border: 'none', background: '#064e3b', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
