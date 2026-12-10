  if (screen === "welcome") {
    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(170deg, #022c22 0%, #064e3b 48%, #0f172a 100%)", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "36px 22px 28px", color: "#fff", boxSizing: "border-box" }}>
        <div style={{ textAlign: "center", marginTop: 12 }}>
          <div style={{ display: "inline-flex", padding: 6, borderRadius: "50%", background: "rgba(52,211,153,0.18)", border: "2px solid #34d399", boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }}>
            <PigeonLogo size={84} />
          </div>
          <div style={{ marginTop: 12, fontSize: 11, fontWeight: 800, letterSpacing: 2, color: "#6ee7b7", textTransform: "uppercase" }}>
            High-Flyer Loft Pro
          </div>
          <h1 style={{ fontSize: 28, lineHeight: 1.2, margin: "8px 0 10px", fontWeight: 800 }}>
            Complete Loft &<br />Tournament Manager
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: "#a7f3d0", opacity: 0.9 }}>
            Pedigree • Flying Logs • Live Munsif Scoreboards
          </p>
        </div>

        <div style={{ width: "100%", maxWidth: 380, margin: "0 auto", display: "grid", gap: 10 }}>
          <button type="button" onClick={() => { setScreen("login"); setSentOtp(""); }} style={{ width: "100%", padding: 14, borderRadius: 14, border: "none", background: "#10b981", color: "#022c22", fontWeight: 800, fontSize: 15, cursor: "pointer", boxShadow: "0 4px 14px rgba(16,185,129,0.4)" }}>
            🔑 Sign In to My Loft
          </button>
          <button type="button" onClick={() => { setScreen("register"); setSentOtp(""); }} style={{ width: "100%", padding: 13, borderRadius: 14, border: "1.5px solid rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.1)", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
            ✨ Create New Account (₹45 / 6 Months)
          </button>
          <div style={{ height: 1, background: "rgba(255,255,255,0.12)", margin: "4px 0" }} />
          <button type="button" onClick={() => { window.location.search = "?scores=1"; }} style={{ width: "100%", padding: 12, borderRadius: 14, border: "1px solid #fbbf24", background: "rgba(251,191,36,0.14)", color: "#fde68a", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
            🏆 Watch Live Scoreboards (No Login)
          </button>
          <button type="button" onClick={handleInstall} style={{ width: "100%", padding: 10, borderRadius: 12, border: "none", background: "transparent", color: "#6ee7b7", fontSize: 12, fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}>
            📲 Install Full-Screen App on Phone
          </button>
        </div>
      </div>
    );
  }
