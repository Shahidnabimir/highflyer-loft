import React, { useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import { getFirestore, doc, setDoc, onSnapshot, serverTimestamp, collection, query, where } from 'firebase/firestore';
import { s } from './styles.js';
import TournamentForm from './TournamentForm.jsx';

const ADMIN_EMAIL = 'zoho5780@gmail.com';
const EMAILJS_SERVICE_ID = 'service_s2m1xaf';
const EMAILJS_TEMPLATE_ID = 'template_cbkwzvn';
const EMAILJS_PUBLIC_KEY = 'f5-_hqgKBMHPvfz2L';

export default function OrganiserRequestForm({ user, onClose, onCreated }) {
  const db = getFirestore();
  const [fullName, setFullName] = useState('');
  const [clubName, setClubName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [existing, setExisting] = useState(null);
  const [sending, setSending] = useState(false);

  const cleanEmail = (user?.email || '').toLowerCase().trim();

  useEffect(() => {
    if (!cleanEmail) return;
    const q = query(collection(db, 'organiser_requests'), where('email', '==', cleanEmail));
    return onSnapshot(q, (snap) => {
      if (!snap.empty) {
        const docs = snap.docs.map(d => d.data());
        const approvedDoc = docs.find(d => d.status === 'approved');
        setExisting(approvedDoc || docs[0]);
      } else {
        setExisting(null);
      }
    });
  }, [db, cleanEmail]);

  if (existing?.status === 'approved') {
    return <TournamentForm user={user} onCreated={onCreated || onClose} />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !clubName.trim() || !city.trim() || phone.trim().length < 10) {
      return alert('Please fill all real organiser details and a valid 10-digit phone number.');
    }
    setSending(true);
    try {
      const payload = {
        uid: user.uid, email: cleanEmail,
        fullName: fullName.trim(), clubName: clubName.trim(), city: city.trim(),
        phone: phone.trim(), notes: notes.trim(), status: 'pending', createdAt: serverTimestamp()
      };
      await setDoc(doc(db, 'organiser_requests', user.uid), payload);
      const msg = `NEW ORGANISER APPLICATION | Name: ${payload.fullName} | Club: ${payload.clubName} | City: ${payload.city} | Phone: ${payload.phone} | Gmail: ${payload.email} | Info: ${payload.notes || 'None'}`;
      await emailjs.send(
        EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID,
        { to_email: ADMIN_EMAIL, email: ADMIN_EMAIL, otp_code: msg, otp: msg, passcode: msg, message: msg },
        { publicKey: EMAILJS_PUBLIC_KEY }
      );
      alert('Details sent to Admin Gmail! Once inspected and approved, you can create your tournament.');
    } catch (err) { alert(err?.text || err?.message || 'Submission failed'); }
    setSending(false);
  };

  return (
    <div style={{ ...s.card, borderLeft: '4px solid #d97706', marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <h3 style={{ margin: 0, color: '#92400e', fontSize: 15 }}>🛡️ Organiser Verification Required</h3>
        <button type="button" onClick={onClose} style={s.logoutBtn}>✕ Close</button>
      </div>
      {existing?.status === 'pending' ? (
        <div style={{ padding: 12, borderRadius: 8, background: '#fffbeb', border: '1px solid #fcd34d', fontSize: 13, color: '#78350f' }}>
          <strong>⏳ Verification Under Review</strong>
          <div style={{ marginTop: 4 }}>Your details ({existing.fullName} • {existing.clubName} • {existing.phone}) are under Admin inspection.</div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={s.col}>
          <div style={{ fontSize: 12, color: '#475569' }}>Submit your real organiser & club details. Admin will inspect them and unlock your tournament creation access.</div>
          <input type="text" placeholder="Real Full Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} required style={s.input} />
          <input type="text" placeholder="Club / Committee Name *" value={clubName} onChange={(e) => setClubName(e.target.value)} required style={s.input} />
          <div style={s.row}>
            <input type="text" placeholder="District / City / Village *" value={city} onChange={(e) => setCity(e.target.value)} required style={s.input} />
            <input type="tel" placeholder="Active Mobile / WhatsApp *" value={phone} onChange={(e) => setPhone(e.target.value)} required style={s.input} />
          </div>
          <input type="text" placeholder="Tournament Name & Approx. Date (Optional)" value={notes} onChange={(e) => setNotes(e.target.value)} style={s.input} />
          <button type="submit" disabled={sending} style={s.greenBtn}>{sending ? 'Sending to Admin...' : 'Submit Details for Organiser Access'}</button>
        </form>
      )}
    </div>
  );
}
