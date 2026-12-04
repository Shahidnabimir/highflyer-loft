import React, { useState } from 'react';
import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { s } from './styles.js';

export default function BirdsRoster({ userId, loftBirds, savedPairs }) {
  const [name, setName] = useState('');
  const [gender, setGender] = useState('Male');
  const [addedDate, setAddedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const handleAddBird = async (e) => {
    e.preventDefault();
    if (!name.trim()) return alert('Enter pigeon name or ring no.');
    await addDoc(collection(getFirestore(), 'loft_birds'), {
      loftId: userId,
      name: name.trim(),
      gender,
      addedDate,
      createdAt: serverTimestamp(),
    });
    setName('');
  };

  const handleDeleteBird = async (id) => {
    if (id && window.confirm('Remove this bird from roster?')) {
      await deleteDoc(doc(getFirestore(), 'loft_birds', id));
    }
  };

  const getFreeDuration = (sinceDate) => {
    if (!sinceDate) return 'Newly free';
    const days = Math.floor(
      (new Date() - new Date(sinceDate)) / (1000 * 60 * 60 * 24)
    );
    if (days <= 0) return 'Free today (0 days)';
    return `Not in breeding for ${days} day${days > 1 ? 's' : ''}`;
  };

  // Combine standalone birds + birds from breeding pairs
  const buildList = (targetGender) => {
    const map = {};
    loftBirds
      .filter((b) => b.gender === targetGender)
      .forEach((b) => {
        map[b.name.toLowerCase()] = {
          id: b.id,
          name: b.name,
          addedDate: b.addedDate,
        };
      });
    savedPairs.forEach((p) => {
      const birdName = targetGender === 'Male' ? p.maleName : p.femaleName;
      if (birdName && !map[birdName.toLowerCase()]) {
        map[birdName.toLowerCase()] = {
          id: null,
          name: birdName,
          addedDate: p.pairingDate?.slice(0, 10),
        };
      }
    });

    return Object.values(map).map((bird) => {
      const birdPairs = savedPairs.filter(
        (p) =>
          (targetGender === 'Male'
            ? p.maleName
            : p.femaleName
          )?.toLowerCase() === bird.name.toLowerCase()
      );
      const activePair = birdPairs.find((p) => !p.endedDate);
      const endedPairs = birdPairs
        .filter((p) => p.endedDate)
        .sort((a, b) => new Date(b.endedDate) - new Date(a.endedDate));

      const freeSince =
        endedPairs.length > 0 ? endedPairs[0].endedDate : bird.addedDate;
      return {
        ...bird,
        inBreeding: Boolean(activePair),
        partner: activePair
          ? targetGender === 'Male'
            ? activePair.femaleName
            : activePair.maleName
          : null,
        freeDuration: activePair ? null : getFreeDuration(freeSince),
      };
    });
  };

  const males = buildList('Male');
  const females = buildList('Female');

  const renderCard = (b) => (
    <div
      key={b.name}
      style={{
        padding: 12,
        borderRadius: 10,
        marginBottom: 8,
        border: b.inBreeding ? '2px solid #ef4444' : '2px solid #10b981',
        background: b.inBreeding ? '#fef2f2' : '#ecfdf5',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <strong
          style={{ fontSize: 15, color: b.inBreeding ? '#991b1b' : '#065f46' }}
        >
          {b.name}
        </strong>
        <span
          style={{
            fontSize: 11,
            fontWeight: 800,
            padding: '3px 8px',
            borderRadius: 12,
            color: '#fff',
            background: b.inBreeding ? '#dc2626' : '#059669',
          }}
        >
          {b.inBreeding ? 'IN BREEDING' : 'FREE / RESTING'}
        </span>
      </div>
      <div
        style={{
          fontSize: 12,
          marginTop: 6,
          fontWeight: 600,
          color: b.inBreeding ? '#b91c1c' : '#047857',
        }}
      >
        {b.inBreeding ? `Paired with: ${b.partner}` : b.freeDuration}
      </div>
      {b.id && (
        <button
          type="button"
          onClick={() => handleDeleteBird(b.id)}
          style={{ ...s.delBtn, marginTop: 6 }}
        >
          Remove
        </button>
      )}
    </div>
  );

  return (
    <section style={{ marginTop: 20 }}>
      {/* ADD MALE OR FEMALE NOT IN BREEDING */}
      <div style={{ ...s.card, marginBottom: 18 }}>
        <h3 style={{ margin: '0 0 10px' }}>
          + Add Male or Female (Not in Breeding)
        </h3>
        <form
          onSubmit={handleAddBird}
          style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
        >
          <input
            type="text"
            placeholder="Pigeon Name / Ring No."
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ ...s.input, flex: 2, minWidth: 140 }}
          />
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            style={{ ...s.input, flex: 1, minWidth: 110 }}
          >
            <option value="Male">Male (Cock)</option>
            <option value="Female">Female (Hen)</option>
          </select>
          <input
            type="date"
            value={addedDate}
            onChange={(e) => setAddedDate(e.target.value)}
            style={{ ...s.input, flex: 1, minWidth: 130 }}
            title="Free since date"
          />
          <button type="submit" style={s.greenBtn}>
            + Add Bird
          </button>
        </form>
      </div>

      {/* SEPARATE COLUMNS FOR MALES & FEMALES */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
        }}
      >
        <div>
          <h3 style={{ margin: '0 0 10px', color: '#1e3a8a' }}>
            All Males ({males.length})
          </h3>
          {males.length === 0 ? (
            <div style={s.empty}>No males added yet.</div>
          ) : (
            males.map(renderCard)
          )}
        </div>
        <div>
          <h3 style={{ margin: '0 0 10px', color: '#9d174d' }}>
            All Females ({females.length})
          </h3>
          {females.length === 0 ? (
            <div style={s.empty}>No females added yet.</div>
          ) : (
            females.map(renderCard)
          )}
        </div>
      </div>
    </section>
  );
}
