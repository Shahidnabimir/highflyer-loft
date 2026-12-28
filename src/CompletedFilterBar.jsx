import React from 'react';
import { s } from './styles.js';

export default function CompletedFilterBar({ year, setYear, searchQuery, setSearchQuery, years }) {
  const sortedYears = [...years].sort((a, b) => a - b);
  const currentIdx = Math.max(0, sortedYears.indexOf(year));

  return (
    <div style={{
      ...s.card,
      background: '#ffffff',
      border: '1px solid #cbd5e1',
      borderLeft: '4px solid #065f46',
      padding: '12px',
      marginBottom: '12px',
      fontFamily: "'Segoe UI', Roboto, Arial, sans-serif",
    }}>
      <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#065f46', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
        🔍 Search Completed Tournaments &amp; Season Year
      </div>

      {/* White Search Bar for Tournament Name or Loft Name */}
      <div style={{ position: 'relative', marginBottom: '10px' }}>
        <input
          type="text"
          style={{
            ...s.input,
            background: '#ffffff',
            color: '#0f172a',
            border: '1.5px solid #94a3b8',
            borderRadius: '8px',
            padding: '9px 30px 9px 12px',
            fontSize: '13.5px',
            fontWeight: 600,
            fontFamily: 'inherit',
          }}
          placeholder="Search tournament name or loft owner..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', color: '#64748b', fontWeight: 900, cursor: 'pointer', fontSize: '14px' }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Clean Year Slider (2023 to 2026+) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#f8fafc', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
        <span style={{ fontSize: '13px', fontWeight: 800, color: '#065f46', minWidth: '88px', whiteSpace: 'nowrap' }}>
          📅 Year: {year}
        </span>
        <input
          type="range"
          min={0}
          max={sortedYears.length - 1}
          value={currentIdx}
          onChange={(e) => setYear(sortedYears[Number(e.target.value)])}
          style={{ flex: 1, accentColor: '#065f46', cursor: 'pointer' }}
        />
        <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', whiteSpace: 'nowrap' }}>
          {sortedYears[0]}–{sortedYears[sortedYears.length - 1]}
        </span>
      </div>
    </div>
  );
}
