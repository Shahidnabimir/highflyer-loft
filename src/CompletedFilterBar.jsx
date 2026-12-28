import React from 'react';
import { s } from './styles.js';

export default function CompletedFilterBar({ searchQuery, setSearchQuery }) {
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
        🔍 Search Completed Tournaments
      </div>

      {/* White Search Bar for Tournament Name, Loft Owner, or Year */}
      <div style={{ position: 'relative' }}>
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
          placeholder="Search tournament, loft owner, or year (e.g. 2026)..."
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
    </div>
  );
}
