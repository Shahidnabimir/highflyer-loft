import React, { useState } from "react";
import { s } from "./styles.js";
import { formatDuration, formatClock } from "./TournamentUtils.js";

export default function TournamentBoard({ activeTourney, activePhase, rankedLofts }) {
  const [expandedLoftId, setExpandedLoftId] = useState("");
  const topThreeLofts = rankedLofts.slice(0, 3);
  const birdSlots = Array.from({ length: activeTourney.birdsPerLoft || 9 }, (_, i) => i + 1);
  const selectedLoftDetail = rankedLofts.find((l) => l.id === expandedLoftId) || null;

  return (
    <>
      <div style={{ marginTop: 12, marginBottom: 14, padding: 10, borderRadius: 10, background: "linear-gradient(135deg, #064e3b 0%, #047857 100%)", color: "#fff" }}>
        <div style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5, color: "#a7f3d0", marginBottom: 8 }}>
          {activePhase === "ended" ? "Final Top 3 Position Holders" : "Live Top 3 Position Holders"}
        </div>
        {topThreeLofts.length === 0 ? (
          <div style={{ fontSize: 12, color: "#ecfdf5" }}>Waiting for lofts and bird arrivals...</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8 }}>
            {topThreeLofts.map((loft, index) => {
              const medals = ["1st Place", "2nd Place", "3rd Place"];
              const badgeBg = index === 0 ? "#fbbf24" : index === 1 ? "#e2e8f0" : "#fdba74";
              return (
                <div key={loft.id} style={{ background: "rgba(255, 255, 255, 0.12)", border: index === 0 ? "1px solid #fbbf24" : "1px solid rgba(255,255,255,0.2)", borderRadius: 8, padding: "8px 10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 6px", borderRadius: 4, background: badgeBg, color: "#0f172a" }}>{medals[index]}</span>
                    <span style={{ fontSize: 11, color: "#d1fae5", fontWeight: 700 }}>{loft.arrivedBirds}/{activeTourney.birdsPerLoft} Arrived</span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{loft.loftName}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#fde68a", marginTop: 2 }}>Line Total: {formatDuration(loft.totalMs)}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <section style={{ ...s.card, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <div>
            <h3 style={{ margin: 0 }}>Standings — {activeTourney.name}</h3>
            <span style={{ fontSize: 11, color: "#64748b" }}>Sorted automatically by highest Line Total • Tap any Loft Name for full bird details</span>
          </div>
          <button type="button" onClick={() => window.print()} style={{ ...s.darkBtn, padding: "6px 12px", fontSize: 12 }}>Print / Save PDF</button>
        </div>

        {rankedLofts.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13 }}>No lofts registered yet.</p>
        ) : (
          <div style={{ overflowX: "auto", border: "1px solid #cbd5e1", borderRadius: 8 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 720 }}>
              <thead>
                <tr style={{ background: "#064e3b", color: "#fff", textAlign: "left" }}>
                  <th style={{ padding: "8px 10px", position: "sticky", left: 0, background: "#064e3b", zIndex: 2 }}>Rank &amp; Loft</th>
                  {birdSlots.map((slot) => (
                    <th key={slot} style={{ padding: "8px 10px", textAlign: "center", whiteSpace: "nowrap" }}>Pigeon {slot}</th>
                  ))}
                  <th style={{ padding: "8px 10px", textAlign: "center", whiteSpace: "nowrap", background: "#047857" }}>Arrived</th>
                  <th style={{ padding: "8px 10px", textAlign: "right", whiteSpace: "nowrap", background: "#065f46" }}>Line Total</th>
                </tr>
              </thead>
              <tbody>
                {rankedLofts.map((loft, idx) => {
                  const isSelected = expandedLoftId === loft.id;
                  const birdsByArrival = [...(loft.birds || [])].sort((a, b) => {
                    if (a.landedMs && b.landedMs) return a.landedMs - b.landedMs;
                    if (a.landedMs) return -1;
                    if (b.landedMs) return 1;
                    return a.slot - b.slot;
                  });
                  return (
                    <React.Fragment key={loft.id}>
                      <tr style={{ borderBottom: "1px solid #e2e8f0", background: idx === 0 ? "#fefce8" : isSelected ? "#ecfdf5" : idx % 2 === 0 ? "#fff" : "#f8fafc" }}>
                        <td onClick={() => setExpandedLoftId(isSelected ? "" : loft.id)} style={{ padding: "8px 10px", fontWeight: 700, color: "#064e3b", cursor: "pointer", position: "sticky", left: 0, background: idx === 0 ? "#fefce8" : isSelected ? "#ecfdf5" : idx % 2 === 0 ? "#fff" : "#f8fafc", textDecoration: "underline", whiteSpace: "nowrap" }}>
                          #{idx + 1} {loft.loftName}
                        </td>
                        {birdSlots.map((slot, colIdx) => {
                          const b = birdsByArrival[colIdx];
                          if (!b) return <td key={slot} style={{ padding: "8px", textAlign: "center" }}>--</td>;
                          const flightMs = b.landedMs && loft.releaseMs ? b.landedMs - loft.releaseMs : 0;
                          return (
                            <td key={slot} style={{ padding: "6px 10px", textAlign: "center", whiteSpace: "nowrap" }}>
                              {b.landedMs ? (
                                <>
                                  <div style={{ fontWeight: 800, color: b.status === "counted" ? "#059669" : "#dc2626" }}>{formatDuration(flightMs)}</div>
                                  <div style={{ fontSize: 10, color: "#475569" }}>{b.ring} • {formatClock(b.landedMs)} {b.status !== "counted" ? `(${b.status.toUpperCase()})` : ""}</div>
                                  {b.gpsMismatch && <div style={{ fontSize: 9, fontWeight: 800, color: "#dc2626" }}>GPS MISMATCH</div>}
                                </>
                              ) : (
                                <span style={{ color: b.status === "missing" ? "#dc2626" : "#94a3b8", fontSize: 11 }}>{b.status === "missing" ? "MISSING" : b.status === "flying" ? "Flying..." : "--"}</span>
                              )}
                            </td>
                          );
                        })}
                        <td style={{ padding: "8px 10px", textAlign: "center", fontWeight: 700, color: "#0f172a", whiteSpace: "nowrap" }}>{loft.arrivedBirds} / {activeTourney.birdsPerLoft}</td>
                        <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 800, fontSize: 13, color: "#064e3b", whiteSpace: "nowrap" }}>{formatDuration(loft.totalMs)}</td>
                      </tr>
                      {isSelected && selectedLoftDetail && (
                        <tr style={{ background: "#f0fdf4" }}>
                          <td colSpan={birdSlots.length + 3} style={{ padding: "10px 12px" }}>
                            <div style={{ fontSize: 12, fontWeight: 700, color: "#064e3b", marginBottom: 6 }}>{selectedLoftDetail.loftName} — Release: {formatClock(selectedLoftDetail.releaseMs)} • Munsif: {selectedLoftDetail.refereeName}</div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                              {(selectedLoftDetail.birds || []).map((b) => (
                                <div key={b.slot} style={{ background: "#fff", border: "1px solid #bbf7d0", borderRadius: 6, padding: "4px 8px", fontSize: 11 }}>
                                  <strong>#{b.slot} {b.ring}:</strong> {b.landedMs ? `${formatClock(b.landedMs)} (${formatDuration(b.landedMs - selectedLoftDetail.releaseMs)}) [${b.status.toUpperCase()}]` : b.status.toUpperCase()}
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
