import React, { useState, useEffect } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, updateDoc, doc, query, where, onSnapshot } from 'firebase/firestore';
import { getBabies } from './pedigree.js';
import { buildPigeonStats } from './flyingHelpers.js';
import FlyingBirdsColumn from './FlyingBirdsColumn.jsx';
import FlyingTopTab from './FlyingTopTab.jsx';
import FlyingMissingTab from './FlyingMissingTab.jsx';
import FlyingReleaseTab from './FlyingReleaseTab.jsx';

export default function FlyingDashboard({ userId, user }) {
  const db = getFirestore();
  const uid = userId || user?.uid || getAuth().currentUser?.uid;
  const [birds, setBirds] = useState([]);
  const [pairs, setPairs] = useState([]);
  const [logs, setLogs] = useState([]);
  const [tab, setTab] = useState('birds');

  useEffect(() => {
    if (!uid) return;
    const u1 = onSnapshot(query(collection(db, 'flying_pigeons'), where('loftId', '==', uid)), (snap) => setBirds(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const u2 = onSnapshot(query(collection(db, 'flight_logs'), where('loftId', '==', uid)), (snap) => setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const u3 = onSnapshot(query(collection(db, 'breeding_pairs'), where('loftId', '==', uid)), (snap) => setPairs(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    return () => { u1(); u2(); u3(); };
  }, [db, uid]);

  const allNames = Array.from(new Set([
    ...birds.map((b) => b.name).filter(Boolean),
    ...pairs.flatMap((p) => getBabies(p).filter((b) => !b.promotedToBreeder).map((b) => b?.name).filter(Boolean))
  ]));
  const flyingNow = logs.filter((l) => !l.landTime && l.status === 'FLYING');
  const missing = logs.filter((l) => l.status === 'MISSING');
  const topCount = buildPigeonStats(logs).length;

  const box = (act, tone = '#059669') => ({
    padding: '10px 6px', borderRadius: 8, cursor: 'pointer', textAlign: 'center',
    border: act ? `2px solid ${tone}` : '1px solid #cbd5e1', background: act ? '#f0fdf4' : '#fff'
  });

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 12 }}>
        <div onClick={() => setTab('birds')} style={box(tab === 'birds')}><div style={{ fontSize: 11 }}>1. Total Flying Pigeons</div><strong>{allNames.length}</strong></div>
        <div onClick={() => setTab('ranking')} style={box(tab === 'ranking')}><div style={{ fontSize: 11 }}>2. Top Flyers</div><strong style={{ color: '#059669' }}>{topCount}</strong></div>
        <div onClick={() => setTab('missing')} style={box(tab === 'missing', '#dc2626')}><div style={{ fontSize: 11 }}>3. Missing Pigeons</div><strong style={{ color: '#dc2626' }}>{missing.length}</strong></div>
        <div onClick={() => setTab('release')} style={box(tab === 'release', '#0284c7')}><div style={{ fontSize: 11 }}>4. Release Pigeons</div><strong style={{ color: '#0284c7' }}>{flyingNow.length} Air</strong></div>
      </div>

      {tab === 'birds' && <FlyingBirdsColumn db={db} uid={uid} birds={birds} pairs={pairs} onPickBird={() => setTab('release')} />}
      {tab === 'ranking' && <FlyingTopTab logs={logs} />}
      {tab === 'missing' && <FlyingMissingTab db={db} missing={missing} />}
      {tab === 'release' && <FlyingReleaseTab db={db} uid={uid} allNames={allNames} flyingNow={flyingNow} missing={missing} onMarkMissing={(id, reason) => { updateDoc(doc(db, 'flight_logs', id), { status: 'MISSING', missingReason: reason }); setTab('missing'); }} />}
    </div>
  );
}
