import React, { useState, useEffect } from 'react';
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  doc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { s } from './styles.js';
import { calcBirdTourneyScore, formatHrsMins } from './tourneyLogic.js';

export default function TournamentDashboard({ user }) {
  const db = getFirestore();
  const [tournaments, setTournaments] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [initialTime, setInitialTime] = useState('06:00');
  const [borderlineTime, setBorderlineTime] = useState('11:00');
  const [lineTime, setLineTime] = useState('18:00');
  const [overtimeAllowed, setOvertimeAllowed] = useState(true);

  const [loftName, setLoftName] = useState('');
  const [pigeonsInput, setPigeonsInput] = useState('');

  useEffect(() => {
    return onSnapshot(collection(db, 'tournaments'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setTournaments(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    });
  }, []);

  const activeTourney = tournaments.find((t) => t.id === selectedId);

  const handleCreateTourney = async (e) => {
    e.preventDefault();
    if (!title.trim()) return alert('Enter tournament name');
    const docRef = await addDoc(collection(db, 'tournaments'), {
      title: title.trim(),
      organizerId: user.uid,
      organizerEmail: user.email,
      initialTime,
      borderlineTime,
      lineTime,
      overtimeAllowed,
      lofts: [],
      createdAt: serverTimestamp(),
    });
    setSelectedId(docRef.id);
    setTitle('');
    setShowCreate(false);
  };

  const handleJoinLoft = async (e) => {
    e.preventDefault();
    if (!loftName.trim() || !pigeonsInput.trim())
      return alert('Enter Loft Name and Pigeon Names');
    const birdNames = pigeonsInput
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);
    const newLoft = {
      ownerId: user.uid,
      loftName: loftName.trim(),
      birds: birdNames.map((name) => ({
        name,
        landTime: '',
        regMins: 0,
        overMins: 0,
        totalMins: 0,
        status: 'FLYING',
      })),
      totalLoftMins: 0,
      totalOverMins: 0,
    };
    const updatedLofts = [...(activeTourney.lofts || []), newLoft];
    await updateDoc(doc(db, 'tournaments', activeTourney.id), {
      lofts: updatedLofts,
    });
    setLoftName('');
    setPigeonsInput('');
  };

  const handleUpdateLandTime = async (loftIndex, birdIndex, newLandTime) => {
    const updatedLofts = [...activeTourney.lofts];
    const targetLoft = { ...updatedLofts[loftIndex] };
    const updatedBirds = [...targetLoft.birds];
    const bird = { ...updatedBirds[birdIndex], landTime: newLandTime };

    const res = calcBirdTourneyScore(
      activeTourney.initialTime,
      activeTourney.borderlineTime,
      activeTourney.lineTime,
      newLandTime,
      activeTourney.overtimeAllowed
    );
    bird.regMins = res.regMins;
    bird.overMins = res.overMins;
    bird.totalMins = res.totalMins;
    bird.status = res.status;

    updatedBirds[birdIndex] = bird;
    targetLoft.birds = updatedBirds;
    targetLoft.totalLoftMins = updatedBirds.reduce(
      (sum, b) => sum + b.totalMins,
      0
    );
    targetLoft.totalOverMins = updatedBirds.reduce(
      (sum, b) => sum + b.overMins,
      0
    );
    updatedLofts[loftIndex] = targetLoft;

    await updateDoc(doc(db, 'tournaments', activeTourney.id), {
      lofts: updatedLofts,
    });
  };

  const rankedLofts = activeTourney
    ? [...(activeTourney.lofts || [])].sort(
        (a, b) => b.totalLoftMins - a.totalLoftMins
      )
    : [];

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 14,
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <h3 style={{ margin: 0 }}>
          High-Flyer Tournaments ({tournaments.length})
        </h3>
        <button
          type="button"
          onClick={() => setShowCreate(!showCreate)}
          style={s.greenBtn}
        >
          {showCreate ? 'Close Form' : '+ Organize New Tournament'}
        </button>
      </div>

      {showCreate && (
        <section
          style={{ ...s.card, marginBottom: 18, borderColor: '#059669' }}
        >
          <h4 style={{ margin: '0 0 12px' }}>Create Live Tournament</h4>
          <form onSubmit={handleCreateTourney} style={s.col}>
            <input
              type="text"
              placeholder="Tournament Title (e.g. Sunday 7-Bird Cup)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={s.input}
            />
            <div style={s.row}>
              <div style={{ flex: 1 }}>
                <label style={s.label}>Initial Time</label>
                <input
                  type="time"
                  value={initialTime}
                  onChange={(e) => setInitialTime(e.target.value)}
                  style={s.input}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={s.label}>Borderline Time</label>
                <input
                  type="time"
                  value={borderlineTime}
                  onChange={(e) => setBorderlineTime(e.target.value)}
                  style={s.input}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={s.label}>Line Time</label>
                <input
                  type="time"
                  value={lineTime}
                  onChange={(e) => setLineTime(e.target.value)}
                  style={s.input}
                />
              </div>
            </div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              <input
                type="checkbox"
                checked={overtimeAllowed}
                onChange={(e) => setOvertimeAllowed(e.target.checked)}
              />
              Count Overtime past Line Time
            </label>
            <button type="submit" style={s.greenBtn}>
              Publish Tournament Live
            </button>
          </form>
        </section>
      )}

      {tournaments.length > 0 && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            overflowX: 'auto',
            marginBottom: 14,
          }}
        >
          {tournaments.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              style={
                t.id === selectedId
                  ? s.darkBtn
                  : { ...s.logoutBtn, color: '#0f172a', borderColor: '#cbd5e1' }
              }
            >
              {t.title} ({(t.lofts || []).length} Lofts)
            </button>
          ))}
        </div>
      )}

      {activeTourney ? (
        <div>
          <section
            style={{
              ...s.card,
              marginBottom: 16,
              background: '#064e3b',
              color: '#fff',
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 800 }}>
              {activeTourney.title}
            </div>
            <div style={{ fontSize: 12, color: '#a7f3d0', marginTop: 4 }}>
              Organizer: {activeTourney.organizerEmail}
            </div>
            <div
              style={{
                display: 'flex',
                gap: 14,
                flexWrap: 'wrap',
                marginTop: 10,
                fontSize: 13,
              }}
            >
              <span>
                <strong>Initial:</strong> {activeTourney.initialTime}
              </span>
              <span>
                <strong>Borderline:</strong> {activeTourney.borderlineTime}
              </span>
              <span>
                <strong>Line Time:</strong> {activeTourney.lineTime}
              </span>
              <span>
                <strong>Overtime:</strong>{' '}
                {activeTourney.overtimeAllowed ? 'ON' : 'OFF'}
              </span>
            </div>
          </section>

          <section style={{ ...s.card, marginBottom: 18 }}>
            <h4 style={{ margin: '0 0 10px' }}>
              + Enter Loft & Pigeons (Up to 60+ Lofts)
            </h4>
            <form onSubmit={handleJoinLoft} style={s.col}>
              <input
                type="text"
                placeholder="Loft Name (e.g. Kashmir Flyers Loft)"
                value={loftName}
                onChange={(e) => setLoftName(e.target.value)}
                style={s.input}
              />
              <input
                type="text"
                placeholder="Pigeon Names / Rings separated by commas (e.g. Bird 1, Bird 2)"
                value={pigeonsInput}
                onChange={(e) => setPigeonsInput(e.target.value)}
                style={s.input}
              />
              <button type="submit" style={s.darkBtn}>
                Join Live Tournament
              </button>
            </form>
          </section>

          <h4 style={{ margin: '0 0 10px' }}>
            Live Leaderboard ({rankedLofts.length} Participating Lofts)
          </h4>
          {rankedLofts.map((loft, lIdx) => {
            const realIndex = activeTourney.lofts.findIndex(
              (x) => x.loftName === loft.loftName && x.ownerId === loft.ownerId
            );
            const canEdit =
              loft.ownerId === user.uid ||
              activeTourney.organizerId === user.uid;

            return (
              <div
                key={lIdx}
                style={{
                  ...s.pairCard,
                  borderLeft:
                    lIdx === 0 ? '5px solid #f59e0b' : '5px solid #059669',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 16 }}>
                      #{lIdx + 1} {loft.loftName}
                    </strong>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Overtime:{' '}
                      <strong>{formatHrsMins(loft.totalOverMins)}</strong>
                    </div>
                  </div>
                  <span style={{ ...s.ageBadge, fontSize: 14 }}>
                    Total: {formatHrsMins(loft.totalLoftMins)}
                  </span>
                </div>

                <div
                  style={{
                    marginTop: 10,
                    borderTop: '1px solid #f1f5f9',
                    paddingTop: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  {loft.birds.map((b, bIdx) => (
                    <div
                      key={bIdx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: 13,
                        flexWrap: 'wrap',
                        gap: 6,
                      }}
                    >
                      <span>
                        <strong>{b.name}</strong> —{' '}
                        <span style={{ color: '#0369a1' }}>{b.status}</span>
                      </span>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        {canEdit ? (
                          <input
                            type="time"
                            value={b.landTime}
                            onChange={(e) =>
                              handleUpdateLandTime(
                                realIndex,
                                bIdx,
                                e.target.value
                              )
                            }
                            style={{
                              padding: '4px 6px',
                              borderRadius: 6,
                              border: '1px solid #cbd5e1',
                            }}
                          />
                        ) : (
                          <span>
                            Landed: <strong>{b.landTime || 'Flying...'}</strong>
                          </span>
                        )}
                        <strong>({formatHrsMins(b.totalMins)})</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={s.empty}>
          No tournaments yet. Click "+ Organize New Tournament" above to start
          one!
        </div>
      )}
    </div>
  );
}
