import React, { useState } from "react";

const YOUR_UPI_ID = "shahidsoob5780@okhdfcbank";
const YOUR_NAME = "Shahid Nabi Mir";

export default function RegisterSubBox({ utr, setUtr, pillInput }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(YOUR_UPI_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div style={{ background: "#f0fdf4", border: "1.5px solid #86efac", borderRadius: 12, padding: 10, textAlign: "left" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <strong style={{ fontSize: 12, color: "#064e3b" }}>💳 6 Months Membership: ₹45</strong>
        <button
          type="button"
          onClick={handleCopy}
          style={{ background: "#16a34a", color: "#fff", border: "none", padding: "5px 10px", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer" }}
        >
          {copied ? "✅ Copied!" : "📋 Copy UPI ID"}
        </button>
      </div>
      <div style={{ fontSize: 11, color: "#166534", marginBottom: 4 }}>
        UPI ID: <strong style={{ userSelect: "all" }}>{YOUR_UPI_ID}</strong> ({YOUR_NAME})
      </div>
      <div style={{ fontSize: 10, color: "#475569", marginBottom: 6 }}>
        Open GPay / PhonePe / mPay → Pay ₹45 to this UPI ID → Paste 12-digit UTR below:
      </div>
      <input
        type="text"
        maxLength={12}
        placeholder="Enter 12-Digit UPI UTR after ₹45 payment *"
        value={utr}
        onChange={(e) => setUtr(e.target.value)}
        required
        style={{ ...pillInput, background: "#fff", border: "1px solid #cbd5e1" }}
      />
    </div>
  );
}
