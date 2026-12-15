  return (
    <div style={{ color: '#0f172a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
        <button type="button" style={{ ...s.darkBtn, width: 'auto', padding: '8px 14px', fontSize: '12px' }} onClick={onBack}>
          ← Back to Tournaments
        </button>
        {(isAdmin || (isOwner && !isRegClosed)) && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" style={{ ...s.darkBtn, width: 'auto', padding: '8px 14px', fontSize: '12px', background: '#1e3a8a', color: '#fff' }} onClick={handleEditClick}>
              ✏️ Edit
            </button>
            <button type="button" style={{ width: 'auto', padding: '8px 14px', fontSize: '12px', fontWeight: 700, borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }} onClick={handleDeleteClick}>
              🗑️ Delete
            </button>
          </div>
        )}
      </div>

      <div style={{ ...s.card, borderTop: '5px solid #dc2626', background: 'linear-gradient(180deg, #fff5f5 0%, #ffffff 42%)', color: '#0f172a', marginBottom: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid #fecaca', paddingBottom: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {tournament.name}
          </h2>
          <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '10px', fontWeight: 800, background: isEnded ? '#1e293b' : '#16a34a', color: '#fff' }}>
            {badge}
          </span>
        </div>

        <div style={{ fontSize: '12px', marginTop: '8px', color: '#1e293b', lineHeight: 1.6 }}>
          <div><strong>📅 Window:</strong> {windowStr} | <strong>🕊️ Lofts:</strong> {(tournament.lofts || []).length}</div>
          <div>
            <strong>⏰ Udaan:</strong> {formatTime12h(tournament.releaseTime)} | <strong>Border:</strong> {formatTime12h(tournament.borderLine)} | <strong>Cut-off:</strong> {formatTime12h(tournament.endTime)}
          </div>
          <div style={{ marginTop: '4px', padding: '6px 8px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
            <strong>💰 Prizes:</strong> 🥇 1st: <strong>{tournament.prize1 || '-'}</strong> | 🥈 2nd: <strong>{tournament.prize2 || '-'}</strong> | 🥉 3rd: <strong>{tournament.prize3 || '-'}</strong>
            {bahadurPrize && <div style={{ color: '#b91c1c', marginTop: '2px' }}>🦅 <strong>Bahadur Pigeon:</strong> <strong>{bahadurPrize}</strong></div>}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '10px', marginBottom: '12px' }}>
        <TournamentControls tournament={tournament} isOwner={isOwner} />
        {isOwner && <BatchMunsifAssign tournament={tournament} />}
      </div>

      {sorted.length === 0 ? (
        <div style={{ ...s.card, textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
          No lofts added yet. Tap <strong>+ Add Loft Registration</strong> above to register the first loft.
        </div>
      ) : (
        sorted.map((loft, rank) => (
          <LoftFlightCard key={loft.id} loft={loft} rank={rank} tournament={tournament} isOwner={isOwner} canEdit={isOwner && isMatchDay && !isEnded} isRegClosed={isRegClosed} onLogLanding={handleLogLanding} onRemove={isOwner && !isRegClosed ? removeLoft : null} />
        ))
      )}
    </div>
  );
}


function localTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getTomorrowStr() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getLoftDate(t, loft) {
  return loft?.rescheduledDate || loft?.flightDate || t.matchDate || '';
}

export function formatTime12h(timeStr) {
  if (!timeStr || !timeStr.includes(':')) return timeStr || '-';
  const [hStr, mStr] = timeStr.split(':');
  let h = Number(hStr);
  const m = String(mStr).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
}

export function getTourneyStatus(t) {
  const now = new Date();
  const todayStr = localTodayStr();
  const rangeStart = t.matchDate || '';
  const rangeEnd = t.matchEndDate || rangeStart;
  const lofts = t.lofts || [];
  const loftDates = lofts.map((l) => getLoftDate(t, l)).filter(Boolean);
  const maxDate = [rangeEnd, ...loftDates].filter(Boolean).sort().pop() || rangeStart;

  const isRegClosed = Boolean(t.regEndDate && todayStr > t.regEndDate);
  const inRange = Boolean(rangeStart && todayStr >= rangeStart && todayStr <= maxDate);
  const isMatchDay = inRange || loftDates.includes(todayStr);
  let isEnded = Boolean(maxDate && todayStr > maxDate);

  if (!isEnded && todayStr === maxDate && t.endTime) {
    const [h, m] = t.endTime.split(':').map(Number);
    const endDt = new Date();
    endDt.setHours(h, m, 0, 0);
    if (now >= endDt) isEnded = true;
  }

  const matchYear = Number((maxDate || rangeStart || '').slice(0, 4)) || new Date().getFullYear();

  let badge = 'REGISTRATION OPEN';
  if (isEnded) badge = 'COMPLETED';
  else if (isMatchDay) badge = 'LIVE';
  else if (isRegClosed) badge = 'LOCKED (10D GAP)';
  return { badge, isRegClosed, isMatchDay, isEnded, matchYear };
}

const toMins = (str) => { if (!str || !str.includes(':')) return 0; const [h, m] = str.split(':').map(Number); return h * 60 + m; };
const fromMins = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
