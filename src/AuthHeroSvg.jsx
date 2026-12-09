import React from "react";
import PigeonLogo from "./PigeonLogo.jsx";

export default function AuthHeroSvg({ onBack }) {
  return (
    <div style={{ position: "relative", background: "linear-gradient(155deg, #064e3b 0%, #14532d 55%, #166534 100%)", padding: "26px 16px 42px", color: "#fff", textAlign: "center", overflow: "hidden" }}>
      {onBack && (
        <button type="button" onClick={onBack} style={{ position: "absolute", top: 14, left: 14, width: 32, height: 32, borderRadius: "50%", border: "none", background: "rgba(255,255,255,0.22)", color: "#fff", fontWeight: "bold", cursor: "pointer" }}>
          ‹
        </button>
      )}
      <div style={{ display: "inline-flex", padding: 8, borderRadius: "50%", background: "rgba(255,255,255,0.12)" }}>
        <PigeonLogo size={64} />
      </div>
      <div style={{ fontSize: 11, letterSpacing: 1.5, opacity: 0.85, marginTop: 6, fontWeight: 700 }}>HIGH-FLYER PIGEON LOFT</div>
      <svg viewBox="0 0 400 48" preserveAspectRatio="none" style={{ position: "absolute", bottom: -1, left: 0, width: "100%", height: 34 }}>
        <path d="M0,18 C110,55 270,-12 400,26 L400,48 L0,48 Z" fill="#ffffff" />
      </svg>
    </div>
  );
}
