import React from "react";

export default function PigeonLogo({ size = 76 }) {
  return (
    <img
      src="/my-pigeon.png?v=2"
      alt="High-Flyer Pigeon"
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        objectFit: "cover",
        border: "3px solid #059669",
        boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
        flexShrink: 0,
        background: "#ecfdf5"
      }}
    />
  );
}
