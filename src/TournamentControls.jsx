import React, { useState } from "react";
import { s } from "./styles.js";
import { formatClock } from "./tournamentUtils.js";

export default function TournamentControls({
  activeTourney, activePhase, viewTab, isOrganizer, canRegisterLofts, busy,
  onSaveLoft, onDeleteLoft, onLockMunsif, onReleaseLoft, onLandBird
}) {
  const [editingLoftId, setEditingLoftId] = useState("");
  const [loftName, setLoftName] = useState("");
  const [refereeName, setRefereeName] = useState("");
  const [refereePin, setRefereePin] = useState("");
  const [birdRingsInput, setBirdRingsInput] = useState("");
  const [munsifDrafts, setMunsifDrafts] = useState({});
  const [unlockedLoftId, setUnlockedLoftId] = useState("");
  const [pinAttempt, setPinAttempt] = useState("");

  const startEditLoft = (loft) => {
    setEditingLoftId(loft.id);
    setLoftName(loft.loftName);
    setRefereeName(loft.refereeName || "");
    setRefereePin(loft.refereePin || "");
    setBirdRingsInput((loft.birds || []).map((b) => b.ring).join(", "));
  };

  const resetLoftForm = () => {
    setEditingLoftId("");
    setLoftName("");
    setRefereeName("");
    setRefereePin("");
    setBirdRingsInput("");
  };

  const handleLoftSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSaveLoft({ editingLoftId, loftName, refereeName, refereePin, birdRingsInput });
    if (ok) resetLoftForm();
  };

  if (viewTab === "audit") {
    return (
      <section style={{ ...s.card, marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 10px" }}>Tamper-Proof Match Activity &amp; GPS Log</h3>
        {(activeTourney.auditLogs || []).length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13 }}>No releases or landings logged yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 6 }}>
            {activeTourney.auditLogs.map((log, i) => (
              <div key={i} style={{ fontSize: 12, padding: "8px 10px", background: "#f8fafc", borderRadius: 6, border: "1px solid #e2e8f0", color: "#0f172a" }}>
                {log}
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <div>
      {isOrganizer && (
        <section style={{ ...s.card, marginBottom: 16 }}>
          {canRegisterLofts ? (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0 }}>{editingLoftId ? "Edit Participating Loft" : "+ Register Participating Loft"}</h3>
                {editingLoftId && (
                  <button type="button" onClick={resetLoftForm} style={{ ...s.logoutBtn, padding: "4px 8px", fontSize: 11 }}>
                    Cancel Edit
                  </button>
                )}
              </div>
              <div style={{ fontSize: 11, color: "#64748b", margin: "4px 0 10px" }}>
                Open until <strong>{activeTourney.registrationEndDate || activeTourney.date}</strong> • Total Participants: <strong>{(activeTourney.lofts || []).length}</strong>
              </div>
              <form onSubmit={handleLoftSubmit} style={s.col}>
                <div style={s.row}>
                  <input type="text" placeholder="Loft Name" value={loftName} onChange={(e) => setLoftName(e.target.value)} required style={s.input} />
                  <input type="text" placeholder={`Pigeon Names comma-separated (${activeTourney.birdsPerLoft} birds)`} value={birdRingsInput} onChange={(e) => setBirdRingsInput(e.target.value)} style={s.input} />
                </div>
                <div style={s.row}>
                  <input type="text" placeholder="Munsif Name (Optional now)" value={refereeName} onChange={(e) => setRefereeName(e.target.value)} style={s.input} />
                  <input type="text" placeholder="4-Digit Munsif PIN (Optional now)" value={refereePin} onChange={(e) => setRefereePin(e.target.value)} style={s.input} />
                </div>
                <button type="submit" style={s.greenBtn}>{editingLoftId ? "Save Loft Changes" : "Add Loft"}</button>
              </form>
            </div>
          ) : (
            <div style={{ padding: 10, background: "#fef3c7", border: "1px solid #fcd34d", borderRadius: 8, fontSize: 12, color: "#92400e", fontWeight: 700 }}>
              Loft Registration Closed ({(activeTourney.lofts || []).length} Participants). Only Munsif assignment is allowed before match day.
            </div>
          )}
        </section>
      )}

      <section style={{ ...s.card, marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 12px" }}>Participating Lofts &amp; Munsif Controls</h3>
        {(activeTourney.lofts || []).length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13 }}>No lofts registered yet.</p>
        ) : (
          (activeTourney.lofts || []).map((loft) => {
            const isUnlocked = unlockedLoftId === loft.id;
            const hasLockedMunsif = Boolean(loft.munsifLocked && loft.refereePin);
            const canAssignMunsif = isOrganizer && !canRegisterLofts && !hasLockedMunsif && activePhase !== "ended";
            const draft = munsifDrafts[loft.id] || { name: loft.refereeName || "", pin: loft.refereePin || "" };

            return (
              <div key={loft.id} style={{ padding: 12, borderRadius: 8, border: "1px solid #cbd5e1", marginBottom: 12, background: "#f8fafc" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div>
                    <strong style={{ fontSize: 15, color: "#064e3b" }}>{loft.loftName}</strong>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      Munsif: <strong>{loft.refereeName || "Not Selected"}</strong> {hasLockedMunsif ? "(Locked)" : ""} • Release: <strong>{formatClock(loft.releaseMs)}</strong>
                    </div>
                  </div>

                  {canRegisterLofts && isOrganizer && (
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" onClick={() => startEditLoft(loft)} style={{ ...s.darkBtn, padding: "4px 10px", fontSize: 11 }}>Edit</button>
                      <button type="button" onClick={() => onDeleteLoft(loft)} style={{ ...s.logoutBtn, color: "#dc2626", borderColor: "#fecaca", padding: "4px 10px", fontSize: 11 }}>Delete</button>
                    </div>
                  )}

                  {!canRegisterLofts && loft.refereePin && !isUnlocked && (
                    <div style={{ display: "flex", gap: 6 }}>
                      <input type="password" placeholder="Munsif PIN" value={pinAttempt} onChange={(e) => setPinAttempt(e.target.value)} style={{ ...s.input, width: 110, padding: "5px 8px", fontSize: 12 }} />
                      <button type="button" onClick={() => { if (pinAttempt.trim() === loft.refereePin) { setUnlockedLoftId(loft.id); setPinAttempt(""); } else alert("Wrong Munsif PIN!"); }} style={{ ...s.darkBtn, padding: "5px 10px", fontSize: 12 }}>Unlock</button>
                    </div>
                  )}

                  {isUnlocked && !loft.releaseMs && (
                    <button type="button" disabled={busy || activePhase !== "live"} onClick={() => onReleaseLoft(loft)} style={{ ...s.greenBtn, padding: "6px 14px", fontSize: 12, opacity: activePhase !== "live" ? 0.5 : 1 }}>
                      {busy ? "Locking GPS..." : activePhase !== "live" ? `Locked until ${activeTourney.date}` : `Release All ${activeTourney.birdsPerLoft} Birds Now`}
                    </button>
                  )}
                </div>

                {canAssignMunsif && (
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid #e2e8f0", display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <input type="text" placeholder="Select Munsif Name" value={draft.name} onChange={(e) => setMunsifDrafts({ ...munsifDrafts, [loft.id]: { ...draft, name: e.target.value } })} style={{ ...s.input, flex: 1, minWidth: 130, padding: "6px 8px", fontSize: 12 }} />
                    <input type="text" placeholder="4-Digit PIN" value={draft.pin} onChange={(e) => setMunsifDrafts({ ...munsifDrafts, [loft.id]: { ...draft, pin: e.target.value } })} style={{ ...s.input, width: 110, padding: "6px 8px", fontSize: 12 }} />
                    <button type="button" onClick={() => onLockMunsif(loft, draft.name, draft.pin)} style={{ ...s.greenBtn, padding: "6px 12px", fontSize: 12 }}>Select &amp; Lock Munsif</button>
                  </div>
                )}

              {isUnlocked && loft.releaseMs && (
                  <div style={{ display: "grid", gap: 6, marginTop: 10, paddingTop: 10, borderTop: "1px solid #e2e8f0" }}>
                    {(loft.birds || []).map((b) => {
                      const isDone = Boolean(b.landedMs) || b.status === "missing";
                      return (
                        <div key={b.slot} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "6px 10px", borderRadius: 6, border: "1px solid #e2e8f0" }}>
                          <strong style={{ fontSize: 13 }}>{b.slot}. {b.ring}</strong>
                          {isDone ? (
                            <span style={{ fontSize: 12, fontWeight: 700, color: b.status === "counted" ? "#059669" : "#dc2626" }}>
                              {b.status.toUpperCase()} {b.landedMs ? `at ${formatClock(b.landedMs)}` : ""} {b.gpsMismatch ? "(GPS MISMATCH)" : ""}
                            </span>
                          ) : (
                            <div style={{ display: "flex", gap: 6 }}>
                              <button type="button" disabled={busy} onClick={() => onLandBird(loft, b.slot, false)} style={{ ...s.greenBtn, padding: "4px 10px", fontSize: 11 }}>Landed Now</button>
                              <button type="button" disabled={busy} onClick={() => onLandBird(loft, b.slot, true)} style={{ ...s.logoutBtn, color: "#dc2626", borderColor: "#fecaca", padding: "4px 8px", fontSize: 11 }}>Missing</button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
                            <div style={{ display: "flex", gap: 6 }}>
                              <button type="button" disabled={busy} onClick={() => onLandBird(loft, b.slot, false)} style={{ ...s.greenBtn, padding: "4px 10px", fontSize: 11 }}>Landed Now</button>
