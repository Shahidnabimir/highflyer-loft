import ErrorCatcher from "./ErrorCatcher.jsx";
import React, { useState, useEffect } from 'react';
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  onSnapshot,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { s } from './styles.js';
import {
  calcFlightMins,
  formatHrsMins,
  buildPigeonStats,
} from './flyingHelpers.js';


export default function FlyingDashboard({ userId, user }) {
  const db = getFirestore();
  userId = userId || user?.uid;
  const [birds, setBirds] = useState([]);
  const [logs, setLogs] = useState([]);
  const [tab, setTab] = useState('ranking'); // "birds", "ranking", or "missing"
  const [expandedBird, setExpandedBird] = useState(null);
  const [hideAlert, setHideAlert] = useState(false);

  const [singleBird, setSingleBird] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [search, setSearch] = useState('');

  // Multi-bird search & release states
  const [releaseSearch, setReleaseSearch] = useState('');
  const [selectedToFly, setSelectedToFly] = useState([]);
  const [startTime, setStartTime] = useState('06:00');
  const [landInputs, setLandInputs] = useState({});

    useEffect(() => {
    if (!userId) return;
    const q1 = query(
      collection(db, 'flying_pigeons'),
      where('loftId', '==', userId)
    );
    const q2 = query(
      collection(db, 'flight_logs'),
      where('loftId', '==', userId)
    );
    const u1 = onSnapshot(q1, (snap) =>
      setBirds(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const u2 = onSnapshot(q2, (snap) =>
      setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    return () => {
      u1();
      u2();
    };
  }, [userId]);

  const handleAddSingle = async (e) => {
    e.preventDefault();
    if (!singleBird.trim()) return;
    await addDoc(collection(db, 'flying_pigeons'), {
      loftId: userId,
      name: singleBird.trim(),
      createdAt: serverTimestamp(),
    });
    setSingleBird('');
  };

  const handleBulkImport = async () => {
    const items = bulkText
      .split(/[\n,]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!items.length)
      return alert('Paste pigeon names or ring numbers first.');
    for (let i = 0; i < items.length; i += 450) {
      const batch = writeBatch(db);
      items.slice(i, i + 450).forEach((name) => {
        batch.set(doc(collection(db, 'flying_pigeons')), {
          loftId: userId,
          name,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
    alert(`Added ${items.length} pigeons!`);
    setBulkText('');
    setShowBulk(false);
  };

  const addBirdToRelease = (rawText) => {
    const names = rawText
      .split(/[\n,\t]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!names.length) return;
    const merged = Array.from(new Set([...selectedToFly, ...names]));
    setSelectedToFly(merged);
    setReleaseSearch('');
  };

  const handleReleaseBirds = async (e) => {
    e.preventDefault();
    const typedNames = releaseSearch
      .split(/[\n,\t]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    const finalBirds = Array.from(new Set([...selectedToFly, ...typedNames]));

    if (!finalBirds.length || !startTime)
      return alert('Select at least 1 pigeon and Start Time.');
    const today = new Date().toISOString().slice(0, 10);
    for (let i = 0; i < finalBirds.length; i += 450) {
      const batch = writeBatch(db);
      finalBirds.slice(i, i + 450).forEach((pigeonName) => {
        batch.set(doc(collection(db, 'flight_logs')), {
          loftId: userId,
          pigeonName,
          date: today,
          startTime,
          landTime: '',
          totalMinutes: 0,
          status: 'FLYING',
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
    setSelectedToFly([]);
    setReleaseSearch('');
  };

  const handleSaveLand = async (log) => {
    const lt = landInputs[log.id];
    if (!lt) return alert('Select landing time first.');
    const mins = calcFlightMins(log.startTime, lt);
    await updateDoc(doc(db, 'flight_logs', log.id), {
      landTime: lt,
      totalMinutes: mins,
      durationLabel: formatHrsMins(mins),
      status: 'LANDED',
    });
  };

  const handleMarkMissing = async (logId) => {
    await updateDoc(doc(db, 'flight_logs', logId), { status: 'MISSING' });
    setHideAlert(false);
    setTab('missing');
  };

  const handleBirdReturned = async (log) => {
    const today = new Date().toISOString().slice(0, 10);
    await updateDoc(doc(db, 'flight_logs', log.id), {
      status: 'RETURNED',
      returnedDate: today,
    });
    alert(`${log.pigeonName} marked as returned back to loft on ${today}!`);
  };

  const getMissingDays = (flyDate) => {
    if (!flyDate) return '0 days';
    const days = Math.floor(
      (new Date() - new Date(flyDate)) / (1000 * 60 * 60 * 24)
    );
    return days <= 0
      ? 'Today (0 days)'
      : `${days} day${days > 1 ? 's' : ''} away`;
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const isAfter5PM = new Date().getHours() >= 17; // 17:00 = 5:00 PM
  const flyingNowLogs = logs.filter(
    (l) => !l.landTime && l.status === 'FLYING'
  );
  const overdueTodayLogs = flyingNowLogs.filter(
    (l) => l.date < todayStr || isAfter5PM
  );
  const missingLogs = logs.filter((l) => l.status === 'MISSING');
  const showLateAlert =
    !hideAlert && (overdueTodayLogs.length > 0 || missingLogs.length > 0);

  const releaseSuggestions = releaseSearch.trim()
    ? birds
        .filter(
          (b) =>
            b.name.toLowerCase().includes(releaseSearch.toLowerCase()) &&
            !selectedToFly.includes(b.name)
        )
        .slice(0, 8)
    : [];
  const filteredBirds = birds.filter((b) =>
  String(b.name || '').toLowerCase().includes(search.toLowerCase())
);

  const filteredBirds = birds.filter((b) =>
    b.name.toLowerCase().includes(search.toLowerCase())
  );

  const boxStyle = (active, alertTone = false) => ({
    ...s.statCard,
    cursor: 'pointer',
    border: active
      ? alertTone
        ? '2px solid #dc2626'
        : '2px solid #059669'
      : '1px solid #e2e8f0',
    background: active ? (alertTone ? '#fef2f2' : '#ecfdf5') : '#fff',
  });

  return (
    <div>
      {/* 3 CLICKABLE STAT BOXES */}
      <div style={s.statsGrid}>
        <div onClick={() => setTab('birds')} style={boxStyle(tab === 'birds')}>
          <div style={s.statLabel}>Total Flying Pigeons</div>
          <div style={s.statVal}>{birds.length}</div>
        </div>
        <div
          onClick={() => setTab('ranking')}
          style={boxStyle(tab === 'ranking')}
        >
          <div style={s.statLabel}>Top Flyers (Hours)</div>
          <div style={{ ...s.statVal, color: '#059669' }}>
            {rankedPigeons.length}
          </div>
        </div>
        <div
          onClick={() => setTab('missing')}
          style={boxStyle(tab === 'missing', true)}
        >
          <div style={s.statLabel}>Not Returned / Missing</div>
          <div style={{ ...s.statVal, color: '#dc2626' }}>
            {missingLogs.length}
          </div>
        </div>
      </div>

      {/* 5:00 PM ONWARDS ALERT BANNER WITH CROSS (X) BUTTON */}
      {showLateAlert && (
        <div
          style={{
            background: '#fef2f2',
            border: '2px solid #ef4444',
            color: '#991b1b',
            padding: 12,
            borderRadius: 10,
            marginBottom: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <div>
            <strong>
              5:00 PM ALERT: {overdueTodayLogs.length} Still Flying |{' '}
              {missingLogs.length} Missing
            </strong>
            <div style={{ fontSize: 12, marginTop: 4 }}>
              {overdueTodayLogs.length > 0 && (
                <div>
                  Still in air after 5:00 PM:{' '}
                  {overdueTodayLogs.map((x) => x.pigeonName).join(', ')}
                </div>
              )}
              {missingLogs.length > 0 && (
                <div>
                  Missing birds:{' '}
                  {missingLogs
                    .map((m) => `${m.pigeonName} (${getMissingDays(m.date)})`)
                    .join(', ')}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setHideAlert(true)}
            style={{
              background: '#fee2e2',
              color: '#991b1b',
              border: '1px solid #fca5a5',
              borderRadius: 6,
              fontWeight: 800,
              fontSize: 15,
              padding: '2px 8px',
              cursor: 'pointer',
            }}
            title="Close alert"
          >
            ×
          </button>
        </div>
      )}

      {/* BOX 1: RELEASE PIGEONS WITH MULTI-BIRD SEARCH PICKER */}
      <section style={{ ...s.card, marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 10px' }}>
          1. Release Pigeons (Start Time Only)
        </h3>
        <form onSubmit={handleReleaseBirds} style={s.col}>
          <div style={s.row}>
            <div style={{ flex: 2, minWidth: 190 }}>
              <label style={s.label}>
                Search & Pick Pigeons (Add 1, 2, or 60+ birds)
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  placeholder="Type pigeon name or ring to search..."
                  value={releaseSearch}
                  onChange={(e) => setReleaseSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addBirdToRelease(releaseSearch);
                    }
                  }}
                  style={s.input}
                />
                <button
                  type="button"
                  onClick={() => addBirdToRelease(releaseSearch)}
                  style={s.darkBtn}
                >
                  + Pick
                </button>
              </div>
              {releaseSuggestions.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 6,
                    marginTop: 6,
                    padding: 8,
                    background: '#f8fafc',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                  }}
                >
                  {releaseSuggestions.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => addBirdToRelease(b.name)}
                      style={{
                        ...s.chip,
                        border: '1px solid #7dd3fc',
                        cursor: 'pointer',
                      }}
                    >
                      + {b.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div style={{ flex: 1, minWidth: 120 }}>
              <label style={s.label}>Release / Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                style={s.input}
              />
            </div>
          </div>

          {selectedToFly.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {selectedToFly.map((name, i) => (
                <span
                  key={i}
                  style={{ ...s.chip, background: '#dcfce7', color: '#166534' }}
                >
                  {name}{' '}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedToFly(selectedToFly.filter((x) => x !== name))
                    }
                    style={{ ...s.chipX, color: '#166534' }}
                  >
                    ×{' '}
                  </button>
                </span>
              ))}
            </div>
          )}

          <button type="submit" style={s.greenBtn}>
            Start Flight Timer ({selectedToFly.length} Selected)
          </button>
        </form>
      </section>

      {/* BOX 2: SEPARATE LANDING TIME LOGGER */}
      {flyingNowLogs.length > 0 && (
        <section
          style={{ ...s.card, marginBottom: 18, borderColor: '#0284c7' }}
        >
          <h3 style={{ margin: '0 0 10px', color: '#0369a1' }}>
            2. Separate Landing Time ({flyingNowLogs.length} In Air)
          </h3>
          {flyingNowLogs.map((log) => (
            <div
              key={log.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 0',
                borderTop: '1px solid #f1f5f9',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div>
                <strong>{log.pigeonName}</strong>{' '}
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  (Date: {log.date} | Start: {log.startTime})
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  type="time"
                  value={landInputs[log.id] || ''}
                  onChange={(e) =>
                    setLandInputs({ ...landInputs, [log.id]: e.target.value })
                  }
                  style={{
                    padding: '5px 8px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleSaveLand(log)}
                  style={{ ...s.darkBtn, padding: '6px 10px' }}
                >
                  Save Land
                </button>
                <button
                  type="button"
                  onClick={() => handleMarkMissing(log.id)}
                  style={{
                    ...s.delBtn,
                    background: '#fee2e2',
                    color: '#b91c1c',
                  }}
                >
                  Not Back
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* SEPARATE TABLE FOR MISSING / UNRETURNED BIRDS */}
      {tab === 'missing' && (
        <section style={{ ...s.card, borderColor: '#ef4444' }}>
          <h3 style={{ margin: '0 0 12px', color: '#991b1b' }}>
            Missing / Unreturned Pigeons Table ({missingLogs.length})
          </h3>
          {missingLogs.length === 0 ? (
            <div style={s.empty}>
              All released pigeons have returned safely!
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 13,
                }}
              >
                <thead>
                  <tr
                    style={{
                      background: '#fef2f2',
                      textAlign: 'left',
                      borderBottom: '2px solid #fecaca',
                    }}
                  >
                    <th style={{ padding: 10 }}>Pigeon Name / Ring</th>
                    <th style={{ padding: 10 }}>Flew Date & Time</th>
                    <th style={{ padding: 10 }}>Time Away</th>
                    <th style={{ padding: 10 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {missingLogs.map((m) => (
                    <tr
                      key={m.id}
                      style={{ borderBottom: '1px solid #f1f5f9' }}
                    >
                      <td style={{ padding: 10, fontWeight: 700 }}>
                        {m.pigeonName}
                      </td>
                      <td style={{ padding: 10, color: '#475569' }}>
                        {m.date} at {m.startTime}
                      </td>
                      <td style={{ padding: 10 }}>
                        <span
                          style={{
                            background: '#fee2e2',
                            color: '#b91c1c',
                            padding: '3px 8px',
                            borderRadius: 12,
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          {getMissingDays(m.date)}
                        </span>
                      </td>
                      <td style={{ padding: 10, display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => handleBirdReturned(m)}
                          style={{
                            background: '#059669',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 6,
                            padding: '5px 10px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Came Back!
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            deleteDoc(doc(db, 'flight_logs', m.id))
                          }
                          style={s.delBtn}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ALL FLYING PIGEONS + ADD OPTION */}
      {tab === 'birds' && (
        <section style={s.card}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <h3 style={{ margin: 0 }}>All Loft Birds ({birds.length})</h3>
            <button
              type="button"
              onClick={() => setShowBulk(!showBulk)}
              style={s.darkBtn}
            >
              {showBulk ? 'Single Add' : 'Bulk Add 500+'}
            </button>
          </div>
          {!showBulk ? (
            <form
              onSubmit={handleAddSingle}
              style={{ display: 'flex', gap: 8, marginBottom: 14 }}
            >
              <input
                type="text"
                placeholder="Enter Pigeon Name or Ring No."
                value={singleBird}
                onChange={(e) => setSingleBird(e.target.value)}
                style={s.input}
              />
              <button type="submit" style={s.greenBtn}>
                + Add
              </button>
            </form>
          ) : (
            <div style={{ ...s.col, marginBottom: 14 }}>
              <textarea
                rows={3}
                placeholder="Paste 500+ names/rings separated by commas or new lines..."
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                style={s.input}
              />
              <button
                type="button"
                onClick={handleBulkImport}
                style={s.greenBtn}
              >
                Import All Birds
              </button>
            </div>
          )}
          <input
            type="text"
            placeholder="Search pigeon name or ring..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...s.input, marginBottom: 12 }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {filteredBirds.map((b) => (
              <span
                key={b.id}
                onClick={() => addBirdToRelease(b.name)}
                style={{ ...s.chip, cursor: 'pointer' }}
              >
                {b.name}{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteDoc(doc(db, 'flying_pigeons', b.id));
                  }}
                  style={s.chipX}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* TOP FLYERS RANKING + FULL FLIGHT HISTORY PER PIGEON */}
      {tab === 'ranking' && (
        <section style={s.card}>
          <input
            type="text"
            placeholder="Search pigeon for full flying history..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...s.input, marginBottom: 14 }}
          />
          <h3 style={{ margin: '0 0 12px' }}>
            Top Flyers Ranking (Tap Pigeon for Full Detail)
          </h3>
          {rankedPigeons.length === 0 ? (
            <div style={s.empty}>
              No completed flights yet. Release birds and log landing time
              above!
            </div>
          ) : (
            rankedPigeons.map((p, idx) => (
              <div
                key={p.name}
                onClick={() =>
                  setExpandedBird(expandedBird === p.name ? null : p.name)
                }
                style={{
                  ...s.pairCard,
                  cursor: 'pointer',
                  borderLeft:
                    idx === 0 ? '5px solid #f59e0b' : '5px solid #059669',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 16 }}>
                      #{idx + 1} {p.name}
                    </strong>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Total Flights: {p.flights.length} (Tap to see all dates &
                      times)
                    </div>
                  </div>
                  <span style={{ ...s.ageBadge, fontSize: 14 }}>
                    Total: {formatHrsMins(p.totalMins)}
                  </span>
                </div>
                {expandedBird === p.name && (
                  <div
                    style={{
                      marginTop: 10,
                      paddingTop: 8,
                      borderTop: '1px solid #e2e8f0',
                      fontSize: 13,
                    }}
                  >
                    {p.flights.map((f) => (
                      <div
                        key={f.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '4px 0',
                        }}
                      >
                        <span>
                          Date: <strong>{f.date}</strong> | Start:{' '}
                          <strong>{f.startTime}</strong> | Land:{' '}
                          <strong>{f.landTime}</strong>
                        </span>
                        <strong style={{ color: '#059669' }}>
                          {formatHrsMins(f.totalMinutes)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
