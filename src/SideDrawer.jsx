import React, { useState } from 'react';
import { s } from './styles.js';

// TODO: Replace these with your exact registered business details before PhonePe verification
const BUSINESS_INFO = {
  legalName: 'High-Flyer Loft Pro',
  address: 'Tral, Pulwama, Jammu & Kashmir - 192123, India',
  email: 'zoho5780@gmail.com',
  phone: '+91-6006386232',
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
          <>
            <h3 style={{ marginTop: 0, color: '#064e3b' }}>Contact Us</h3>
            <p>For billing, subscription support, tournament queries, or account assistance, reach out to us using the details below:</p>
            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', lineHeight: '1.6' }}>
              <div><strong>Legal Entity Name:</strong> {BUSINESS_INFO.legalName}</div>
              <div><strong>Registered Address:</strong> {BUSINESS_INFO.address}</div>
              <div><strong>Support Email:</strong> {BUSINESS_INFO.email}</div>
              <div><strong>Support Phone:</strong> {BUSINESS_INFO.phone}</div>
              <div><strong>Website:</strong> {BUSINESS_INFO.website}</div>
              <div><strong>Support Hours:</strong> Monday – Saturday, 10:00 AM – 6:00 PM IST</div>
            </div>
          </>
        );

      case 'privacy':
        return (
          <>
            <h3 style={{ marginTop: 0, color: '#064e3b' }}>Privacy Policy</h3>
            <p><strong>Effective Date:</strong> December 2026</p>
            <p><strong>1. Information We Collect:</strong> {BUSINESS_INFO.legalName} collects basic account details including your name, email address, phone number, loft records, breeding pedigrees, and flight logs to provide loft management and tournament tracking services.</p>
            <p><strong>2. Payment Information:</strong> All online payments are processed securely via PhonePe Payment Gateway. We do not store your credit/debit card numbers, UPI PINs, or net banking passwords on our servers.</p>
            <p><strong>3. How We Use Data:</strong> Your data is used strictly to maintain your loft records, verify tournament participation, manage active subscriptions, and provide customer support. We never sell or rent your personal data to third parties.</p>
            <p><strong>4. Contact:</strong> For data access or deletion requests, contact us at <strong>{BUSINESS_INFO.email}</strong>.</p>
          </>
        );

      case 'terms':
        return (
          <>
            <h3 style={{ marginTop: 0, color: '#064e3b' }}>Terms & Conditions</h3>
            <p><strong>1. Acceptance of Terms:</strong> By accessing or subscribing to {BUSINESS_INFO.legalName} ({BUSINESS_INFO.website}), you agree to follow these Terms & Conditions.</p>
            <p><strong>2. Services & Pricing:</strong> We provide digital loft management, pedigree tracking, flight timers, and live pigeon tournament management tools. All subscription and organiser fees are listed clearly in <strong>Indian Rupees (INR ₹)</strong> inclusive of applicable taxes unless stated otherwise.</p>
            <p><strong>3. User Conduct:</strong> Users and tournament organisers must enter accurate loft, release, and flight timing records. Any manipulation of tournament logs or misuse of platform features may lead to account suspension.</p>
            <p><strong>4. Governing Law:</strong> These terms are governed by the laws of India, with jurisdiction in Jammu & Kashmir.</p>
          </>
        );

      case 'refund':
        return (
          <>
            <h3 style={{ marginTop: 0, color: '#064e3b' }}>Refund & Cancellation Policy</h3>
            <p><strong>1. Subscription Cancellations:</strong> You may stop using your subscription at any time. Because digital loft access and organiser privileges are activated immediately upon payment, active subscription periods are non-cancellable once activated.</p>
            <p><strong>2. Refund Eligibility:</strong> Refunds are issued only in cases of duplicate transactions, accidental double billing, or technical failure where a paid subscription or organiser status was not activated within 24 hours of successful payment.</p>
            <p><strong>3. Refund Timeline:</strong> To request a refund, email <strong>{BUSINESS_INFO.email}</strong> with your transaction ID within 7 days of payment. Once approved, refunds are processed and credited back to the original payment method within <strong>5–7 business days</strong>.</p>
          </>
        );

      case 'shipping':
        return (
          <>
            <h3 style={{ marginTop: 0, color: '#064e3b' }}>Shipping & Delivery Policy</h3>
            <p><strong>1. Digital Service Delivery:</strong> {BUSINESS_INFO.legalName} provides purely digital software services (cloud loft management, pedigree records, and live tournament tools). <strong>No physical goods are shipped.</strong></p>
            <p><strong>2. Activation Timeline:</strong> Upon successful payment confirmation via PhonePe Payment Gateway, your subscription plan or tournament organiser access is activated <strong>instantly (within 5–15 minutes)</strong> on your registered account.</p>
            <p><strong>3. Delivery Confirmation:</strong> You can verify your active plan duration directly inside the app's Side Drawer under your profile summary. If access is not updated within 1 hour of payment, contact <strong>{BUSINESS_INFO.email}</strong>.</p>
          </>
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
          <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', marginTop: '12px', fontSize: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{user?.displayName || userProfile?.name || 'Loft Flyer'}</div>
          <div style={{ color: '#475569', wordBreak: 'break-all' }}>{user?.email}</div>
          <div style={{ marginTop: '4px', color: '#15803d', fontWeight: 'bold' }}>Plan: Active ({daysLeft} days left)</div>
          <button onClick={copyId} style={{ ...s.darkBtn, marginTop: '6px', padding: '5px 8px', fontSize: '11px', width: '100%' }}>📋 Copy My Munsif User ID</button>
        </div>

        <div style={{ marginTop: '14px', fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>NAVIGATION</div>
        {navItems.map((n) => (
          <button key={n.id} onClick={() => go(n.id)} style={{ textAlign: 'left', padding: '10px', marginTop: '4px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', background: mainTab === n.id ? '#16a34a' : '#f1f5f9', color: mainTab === n.id ? '#fff' : '#1e293b' }}>
            {n.label}
          </button>
        ))}

        {/* PhonePe Compliance: Legal & Support Links */}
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
          <button type="button" onClick={confirmLogout} style={{ width: '100%', padding: '11px', borderRadius: '8px', border: '1.5px solid #dc2626', background: '#fef2f2', color: '#dc2626', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}>
