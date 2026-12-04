import React, { useState, useEffect } from 'react';
import {
  getFirestore,
  collection,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { s } from './styles.js';

export default function AdminDashboard() {
  const db = getFirestore();
  const [users, setUsers] = useState([]);
  const [tournaments, setTournaments] = useState([]);

  useEffect(() => {
    const u1 = onSnapshot(collection(db, 'users'), (snap) =>
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const u2 = onSnapshot(collection(db, 'tournaments'), (snap) =>
      setTournaments(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    return () => {
      u1();
      u2();
    };
  }, []);

  const toggleBan = async (u) => {
    await updateDoc(doc(db, 'users', u.id), {
      status: u.status === 'banned' ? 'active' : 'banned',
    });
  };

  const toggleRole = async (u) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    if (
      window.confirm(`Make ${u.phone || u.email} an ${nextRole.toUpperCase()}?`)
    ) {
      await updateDoc(doc(db, 'users', u.id), { role: nextRole });
    }
  };

  const handleDeleteTourney = async (id, title) => {
    if (window.confirm(`Delete tournament "${title}"?`))
      await deleteDoc(doc(db, 'tournaments', id));
  };

  return (
    <div>
      <div style={s.statsGrid}>
        <div style={s.statCard}>
          <div style={s.statLabel}>Registered Lofts</div>
          <div style={s.statVal}>{users.length}</div>
        </div>
        <div style={s.statCard}>
          <div style={s.statLabel}>Live Tournaments</div>
          <div style={{ ...s.statVal, color: '#059669' }}>
            {tournaments.length}
          </div>
        </div>
      </div>

      <section style={{ ...s.card, marginBottom: 18 }}>
        <h3 style={{ margin: '0 0 12px' }}>
          Admin: Loft Owners ({users.length})
        </h3>
        {users.map((u) => (
          <div
            key={u.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 0',
              borderTop: '1px solid #f1f5f9',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div>
              <strong>{u.phone || u.email || u.id}</strong>
              <div style={{ fontSize: 12, color: '#64748b' }}>
                Role: <strong>{(u.role || 'user').toUpperCase()}</strong> |
                Status: <strong>{(u.status || 'active').toUpperCase()}</strong>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => toggleRole(u)}
                style={{ ...s.delBtn, background: '#e0f2fe', color: '#0369a1' }}
              >
                {u.role === 'admin' ? 'Make User' : 'Make Admin'}
              </button>
              <button
                type="button"
                onClick={() => toggleBan(u)}
                style={{
                  ...s.delBtn,
                  background: u.status === 'banned' ? '#dcfce7' : '#fee2e2',
                  color: u.status === 'banned' ? '#15803d' : '#b91c1c',
                }}
              >
                {u.status === 'banned' ? 'Unban' : 'Ban'}
              </button>
            </div>
          </div>
        ))}
      </section>

      <section style={s.card}>
        <h3 style={{ margin: '0 0 12px' }}>
          Admin: Tournaments ({tournaments.length})
        </h3>
        {tournaments.length === 0 ? (
          <div style={s.empty}>No tournaments yet.</div>
        ) : (
          tournaments.map((t) => (
            <div
              key={t.id}
              style={{
                ...s.pairCard,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <strong>{t.title}</strong>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  Host: {t.organizerEmail} | Lofts: {(t.lofts || []).length}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteTourney(t.id, t.title)}
                style={s.delBtn}
              >
                Delete
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
