import React from 'react';

const DROPS = Array.from({ length: 18 }, (_, i) => (i * 5.5 + 3) % 98);

export default function RainShowerOverlay() {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 1 }}>
      <style>{`
        @keyframes hflRainFall {
          0% { transform: translateY(-20px); opacity: 0; }
          20% { opacity: 0.85; }
          100% { transform: translateY(220px); opacity: 0; }
        }
      `}</style>
      {DROPS.map((leftPct, idx) => (
        <span
          key={idx}
          style={{
            position: 'absolute',
            top: 0,
            left: `${leftPct}%`,
            width: '2px',
            height: '16px',
            borderRadius: '2px',
            background: 'linear-gradient(180deg, rgba(147,197,253,0) 0%, #93c5fd 100%)',
            animation: `hflRainFall ${0.85 + (idx % 4) * 0.18}s linear ${(idx % 5) * 0.15}s infinite`,
          }}
        />
      ))}
    </div>
  );
}
