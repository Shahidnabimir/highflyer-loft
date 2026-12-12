import React from "react";

const YOUR_UPI_ID = "shahidsoob5780@okhdfcbank"; // Put your GPay / PhonePe / Paytm UPI ID here
const YOUR_NAME = "Shahid Nabi Mir";

export default function RegisterSubBox({ utr, setUtr, pillInput }) {
  const upiLink = `upi://pay?pa=${encodeURIComponent(YOUR_UPI_ID)}&pn=${encodeURIComponent(YOUR_NAME)}&am=45&cu=INR&tn=${encodeURIComponent("High-Flyer Loft 6 Months")}`;

  return (
    <div style={{ background: "#f0fdf4", border: "1.5px solid #86efac", borderRadius: 12, padding: 10, textAlign: "left" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <strong style={{ fontSize: 12, color: "#064e3b" }}>💳 6 Months Membership: ₹45</strong>
        <a href={upiLink} style={{ background: "#16a34a", color: "#fff", padding: "4px 9px", borderRadius: 8, fontSize: 11, fontWeight: 700, textDecoration: "none" }}>
          Pay ₹45 UPI
        </a>
      </div>
      <div style={{ fontSize: 11, color: "#166534", marginBottom: 6 }}>
        UPI ID: <strong style={{ userSelect: "all" }}>{YOUR_UPI_ID}</strong>
      </div>
      <input
        type="text"
        placeholder="Enter 12-Digit UPI UTR after ₹45 payment *"
        value={utr}
        onChange={(e) => setUtr(e.target.value)}
        required
        style={{ ...pillInput, background: "#fff", border: "1px solid #cbd5e1" }}
      />
    </div>
  );
}
