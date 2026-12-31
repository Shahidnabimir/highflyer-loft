import React, { useState, useEffect } from 'react';

export default function BroadcastHeader({ onLogin }) {
  const [istTime, setIstTime] = useState('');

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }).format(new Date());
        setIstTime(`${formatted.toUpperCase()} IST`);
      } catch (_) {
        setIstTime('');
      }
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'linear-gradient(90deg, #022c22 0%, #064e3b 100%)',
        borderBottom: '2px solid #f59e0b',
        color: '#ffffff',
        padding: '10px 16px',
        boxShadow: '0 4px 16px rgba(2, 44, 34, 0.25)',
      }}
    >
      <div style={{ maxWidth: '1080px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>🕊️</span>
          <div>
            <div style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif", fontSize: '15px', fontWeight: 800, color: '#ffffff', letterSpacing: '0.3px', lineHeight: 1.15 }}>
              High-Flyer Loft <span style={{ color: '#fbbf24' }}>— Live Scoreboard</span>
            </div>
            <div style={{ fontSize: '10px', fontWeight: 700, color: '#a7f3d0', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
              Official Kashmir High-Flying Telemetry
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {istTime && (
            <span style={{ fontFamily: 'monospace', fontSize: '11.5px', fontWeight: 800, color: '#fef3c7', background: 'rgba(0,0,0,0.28)', border: '1px solid rgba(251,191,36,0.35)', padding: '5px 10px', borderRadius: '8px' }}>
              ⏱ {istTime}
            </span>
          )}
          <button
            type="button"
            onClick={onLogin}
            style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: '#022c22', border: 'none', borderRadius: '8px', padding: '7px 14px', fontSize: '12px', fontWeight: 900, cursor: 'pointer', boxShadow: '0 2px 8px rgba(245,158,11,0.3)' }}
          >
            Loft Login
          </button>
        </div>
      </div>
    </header>
  );
}
