import React from 'react';

export default function PigeonLogo({ size = 68 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #ecfdf5, #a7f3d0)',
        border: '2px solid #059669',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: '0 4px 10px rgba(0,0,0,0.12)',
      }}
    >
      <svg
        width={size * 0.72}
        height={size * 0.72}
        viewBox="0 0 64 64"
        fill="none"
      >
        <path
          d="M52 14C43 15 35 21 31 28C26 22 17 17 8 18C13 24 19 29 25 32C19 35 12 37 6 37C13 41 22 41 29 38C31 44 35 50 42 54L44 46C48 45 52 41 53 36C56 35 59 33 60 30C57 30 55 29 53 28C54 23 54 18 52 14Z"
          fill="#064e3b"
        />
        <path
          d="M31 28C35 21 43 15 52 14C49 20 44 26 37 30L31 28Z"
          fill="#10b981"
        />
        <circle cx="50" cy="26" r="1.8" fill="#ffffff" />
      </svg>
    </div>
  );
}
