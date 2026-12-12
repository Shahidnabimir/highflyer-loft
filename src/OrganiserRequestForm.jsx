import React, { useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import { getFirestore, doc, setDoc, onSnapshot, serverTimestamp, collection, query, where } from 'firebase/firestore';
import { s } from './styles.js';

const ADMIN_EMAIL = 'zoho5780@gmail.com';
const EMAILJS_SERVICE_ID = 'service_s2m1xaf';
const EMAILJS_TEMPLATE_ID = 'template_cbkwzvn';
const EMAILJS_PUBLIC_KEY = 'f5-_hqgKBMHPvfz2L';

const DISTRICTS = [
  'Srinagar', 'Anantnag', 'Pulwama', 'Shopian', 'Kulgam',
  'Budgam', 'Baramulla', 'Bandipora', 'Kupwara', 'Ganderbal', 'Jammu', 'Other'
];

export default function OrganiserRequestForm({ user, onClose }) {
  const db = getFirestore();
  const [fullName, setFullName] = useState('');
  const [loftOrUstad, setLoftOrUstad] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('');
  const [tehsil, setTehsil] = useState('');
  const [clubName, setClubName] = useState('');
  const [clubProof, setClubProof] = useState('');
  const [proposedTourney, setProposedTourney] = useState('');
  const [proposedDate, setProposedDate] = useState('');
  const [expectedLofts, setExpectedLofts] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [existing, setExisting] = useState(null);
  const [sending, setSending] = useState(false);

  const cleanEmail = (user?.email || '').toLowerCase().trim();

  useEffect(() => {
    if (!cleanEmail) return;
    const q = query(collection(db, 'organiser_requests'), where('email', '==', cleanEmail));
    return onSnapshot(q, (snap) => {
      if (!snap.empty) {
        const docs = snap.docs.map((d) => d.data());
        const pendingDoc = docs.find((d) => d.status === 'pending');
        setExisting(pendingDoc || docs[0]);
      } else {
        setExisting(null);
      }
    });
  }, [db, cleanEmail]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const digitsOnly = phone.replace(/\D/g, '');

    if (!fullName.trim() || !loftOrUstad.trim() || !clubName.trim() || !district || !tehsil.trim()) {
      return alert('Please fill your Full Name, Loft/Ustad Name, Club Name, District, and Tehsil/Area.');
    }
    if (digitsOnly.length !== 10) {
      return alert('Please enter an exact 10-digit WhatsApp / Calling mobile number.');
    }
    if (!clubProof.trim()) {
      return alert('Please enter your Club / Society Verification (Committee Role or Senior Ustad Name & Phone).');
    }
    if (!proposedTourney.trim() || !proposedDate || !expectedLofts) {
      return alert('Please enter the Proposed Tournament Name, Tentative Date, and Expected Lofts.');
    }
    if (!agreed) {
      return alert('Please tick the Anti-Spam Declaration checkbox before submitting.');
    }

    setSending(true);
    try {
      const locationStr = `${tehsil.trim()}, Dist. ${district}`;
      const tourneySummary = `${proposedTourney.trim()} (${proposedDate})`;
      const submittedTime = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

      const payload = {
        uid: user.uid,
        email: cleanEmail,
        fullName: fullName.trim(),
        loftOrUstad: loftOrUstad.trim(),
        phone: digitsOnly,
        district,
        tehsil: tehsil.trim(),
        city: locationStr,
        clubName: clubName.trim(),
        clubProof: clubProof.trim(),
        proposedTourney: proposedTourney.trim(),
        proposedDate,
        expectedLofts: Number(expectedLofts) || 0,
        notes: `Ustad: ${loftOrUstad.trim()} | Club Ref: ${clubProof.trim()} | Event: ${tourneySummary} | Lofts: ${expectedLofts}`,
        status: 'pending',
        createdAt: serverTimestamp()
      };

      await setDoc(doc(db, 'organiser_requests', user.uid), payload);

      const formattedStory = [
        '🕊️ HIGH-FLYER LOFT — NEW ORGANISER APPLICATION',
        '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
        '',
        '1. APPLICANT & LOFT IDENTITY',
        `   • Full Name          : ${payload.fullName}`,
        `   • Loft / Ustad Name  : ${payload.loftOrUstad}`,
        `   • WhatsApp / Call    : +91 ${payload.phone}`,
        `   • Registered Gmail   : ${payload.email}`,
        '',
        '2. CLUB & LOCATION DETAILS',
        `   • Club / Committee   : ${payload.clubName}`,
        `   • Club Verification  : ${payload.clubProof}`,
        `   • District           : ${payload.district}`,
        `   • Tehsil / Village   : ${payload.tehsil}`,
        '',
        '3. PROPOSED TOURNAMENT PLAN',
        `   • Tournament Name    : ${payload.proposedTourney}`,
        `   • Tentative Date     : ${payload.proposedDate}`,
        `   • Expected Lofts     : ${payload.expectedLofts} Lofts`,
        '',
        '4. ANTI-SPAM DECLARATION',
        '   • Status             : ACCEPTED (Confirmed genuine event; agreed to account ban if fake)',
        `   • Submitted At       : ${submittedTime}`,
        '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
        '👉 Open Admin Panel in High-Flyer Loft App to Approve or Reject.'
      ].join('\n');

      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          to_email: ADMIN_EMAIL,
          email: ADMIN_EMAIL,
          otp_code: formattedStory,
          otp: formattedStory,
          passcode: formattedStory,
          message: formattedStory
        },
        { publicKey: EMAILJS_PUBLIC_KEY }
      );

      alert('Application sent to Admin Gmail! We will verify your details via WhatsApp/Call before approving.');
    } catch (err) {
      alert(err?.text || err?.message || 'Submission failed');
    }
    setSending(false);
  };


  return (
    <div style={{ ...s.card, borderLeft: '4px solid #d97706', marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <h3 style={{ margin: 0, color: '#92400e', fontSize: 15 }}>🛡️ Organiser Verification Required</h3>
        <button type="button" onClick={onClose} style={s.logoutBtn}>✕ Close</button>
      </div>

      {existing?.status === 'pending' ? (
        <div style={{ padding: 12, borderRadius: 8, background: '#fffbeb', border: '1px solid #fcd34d', fontSize: 13, color: '#78350f', lineHeight: 1.6 }}>
          <strong>⏳ Verification Under Review</strong>
          <div style={{ marginTop: 4 }}>
            <strong>{existing.fullName}</strong> ({existing.loftOrUstad || existing.clubName}) • {existing.city} • 📞 {existing.phone}
          </div>
          {existing.proposedTourney && (
            <div style={{ fontSize: 12, marginTop: 2 }}>
              Event: <strong>{existing.proposedTourney}</strong> ({existing.proposedDate || 'Date TBD'} • {existing.expectedLofts || '?'} Lofts)
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={s.col}>
          {existing?.status === 'used' && (
            <div style={{ padding: 8, borderRadius: 6, background: '#fef2f2', border: '1px solid #fecaca', fontSize: 12, color: '#991b1b' }}>
              Your previous tournament quota has been used. Submit a new application below if you want to host another tournament.
            </div>
          )}

          <div style={{ fontSize: 12, color: '#475569' }}>
            To prevent spam and fake tournaments, submit your real identity, club verification, and event details. All details are sent to Admin for inspection.
          </div>

          <div style={s.row}>
            <input type="text" placeholder="Your Real Full Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} required style={s.input} />
            <input type="text" placeholder="Loft / Ustad Name *" value={loftOrUstad} onChange={(e) => setLoftOrUstad(e.target.value)} required style={s.input} />
          </div>

          <div style={s.row}>
            <input type="tel" maxLength={10} placeholder="10-Digit WhatsApp / Call No. *" value={phone} onChange={(e) => setPhone(e.target.value)} required style={s.input} />
            <input type="text" placeholder="Club / Committee Name *" value={clubName} onChange={(e) => setClubName(e.target.value)} required style={s.input} />
          </div>

          <input
            type="text"
            placeholder="Club Role or Senior Ustad Reference (Name & Phone) *"
            value={clubProof}
            onChange={(e) => setClubProof(e.target.value)}
            required
            style={s.input}
          />

          <div style={s.row}>
            <select value={district} onChange={(e) => setDistrict(e.target.value)} required style={s.input}>
              <option value="">Select District *</option>
              {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input type="text" placeholder="Tehsil / Village / Area *" value={tehsil} onChange={(e) => setTehsil(e.target.value)} required style={s.input} />
          </div>

          <div style={s.row}>
            <input type="text" placeholder="Proposed Tournament Name *" value={proposedTourney} onChange={(e) => setProposedTourney(e.target.value)} required style={s.input} />
            <input type="number" min="2" max="200" placeholder="Expected Lofts (e.g. 15) *" value={expectedLofts} onChange={(e) => setExpectedLofts(e.target.value)} required style={s.input} />
          </div>

          <div style={s.col}>
            <label style={s.label}>Proposed Tournament Date *</label>
            <input type="date" value={proposedDate} onChange={(e) => setProposedDate(e.target.value)} required style={s.input} />
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: '#1e293b', cursor: 'pointer', marginTop: 4, background: '#f8fafc', padding: 8, borderRadius: 6, border: '1px solid #e2e8f0' }}>
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={{ marginTop: 2 }} />
            <span>
              <strong>Anti-Spam Declaration:</strong> I confirm this is a real tournament with genuine participants. Creating fake or test tournaments will permanently ban my account.
            </span>
          </label>

          <button type="submit" disabled={sending} style={s.greenBtn}>
            {sending ? 'Sending Details to Admin Gmail...' : 'Submit Verification & Request Access'}
          </button>
        </form>
      )}
    </div>
  );
}
