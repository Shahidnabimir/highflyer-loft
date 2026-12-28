import React from 'react';
import { s } from './styles.js';

export default function CompletedFilterBar({ year, setYear, searchQuery, setSearchQuery, years }) {
  return (
    <div style={{
      ...s.card,
      background: 'linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)',
      border: '1px solid #cbd5e1',
      borderLeft: '4px solid #0f172a',
      padding: '10px 12px',
      marginBottom: '12px',
    }}>
      <div style={{ fontSize: '11px', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px' }}>
        🔍 Search Completed Results &amp; Season Year
      </div>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 2, minWidth: '190px' }}>
          <input
            type="text"
            style={{ ...s.input, paddingRight: searchQuery ? '28px' : '10px', fontSize: '13px', fontWeight: 600, color: '#0f172a' }}
            placeholder="Search tournament or loft name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', color: '#64748b', fontWeight: 900, cursor: 'pointer', fontSize: '13px' }}
            >
              ✕
            </button>
          )}
        </div>

        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          style={{ ...s.input, flex: 1, minWidth: '115px', maxWidth: '150px', fontSize: '13px', fontWeight: 800, color: '#065f46', background: '#f0fdf4', borderColor: '#86efac', cursor: 'pointer' }}
        >
          {years.map((y) => (
            <option key={y} value={y}>🏆 {y}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
