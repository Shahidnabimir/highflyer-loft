  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (userOtp.trim() !== sentOtp) return alert("Incorrect 6-digit OTP! Check your Gmail and try again.");
    const cleanUtr = utr.replace(/\D/g, "");
    setLoading(true);
    try {
      window.localStorage.setItem("hflp_new_login", "1");
      if (fullName.trim()) window.localStorage.setItem("hflp_name", fullName.trim());
      if (!isVipEmail && cleanUtr) window.localStorage.setItem("hflp_utr", cleanUtr);
      let cred;
      try { cred = await signInWithEmailAndPassword(auth, cleanEmail, internalPass(cleanEmail)); }
      catch { cred = await createUserWithEmailAndPassword(auth, cleanEmail, internalPass(cleanEmail)); }

      if (cred?.user?.uid) {
        if (!isVipEmail && cleanUtr.length === 12) {
          await setDoc(doc(db, "used_utrs", cleanUtr), {
            email: cleanEmail, uid: cred.user.uid, createdAt: serverTimestamp()
          }).catch(() => {});
        }
        await setDoc(doc(db, "users", cred.user.uid), {
          email: cleanEmail,
          ownerName: fullName.trim() || cleanEmail.split("@")[0],
          role: "user",
          status: "active",
          paymentStatus: isVipEmail ? "free_admin_gift" : "pending",
          lastUtr: isVipEmail ? "" : cleanUtr
        }, { merge: true }).catch(() => {});
      }
    } catch (err) { alert(err.message.replace("Firebase:", "").trim()); }
    setLoading(false);
  };

  const pillInput = { width: "100%", padding: "10px 14px", borderRadius: 12, border: "none", background: "#e8f0ea", color: "#0f172a", fontSize: 13, boxSizing: "border-box" };
  const greenPill = { width: "100%", padding: "12px", borderRadius: 22, border: "none", background: "#2e6f40", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" };

  if (screen === "welcome") {
    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(170deg, #022c22 0%, #064e3b 48%, #0f172a 100%)", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "36px 22px 28px", color: "#fff", boxSizing: "border-box" }}>
        <div style={{ textAlign: "center", marginTop: 12 }}>
          <div style={{ display: "inline-flex", padding: 6, borderRadius: "50%", background: "rgba(52,211,153,0.18)", border: "2px solid #34d399", boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }}>
            <PigeonLogo size={84} />
          </div>
          <div style={{ marginTop: 12, fontSize: 11, fontWeight: 800, letterSpacing: 2, color: "#6ee7b7", textTransform: "uppercase" }}>High-Flyer Loft Pro</div>
          <h1 style={{ fontSize: 28, lineHeight: 1.2, margin: "8px 0 10px", fontWeight: 800 }}>Complete Loft &<br />Tournament Manager</h1>
          <p style={{ margin: 0, fontSize: 13, color: "#a7f3d0", opacity: 0.9 }}>Pedigree • Flying Logs • Live Munsif Scoreboards</p>
        </div>
        <div style={{ width: "100%", maxWidth: 380, margin: "0 auto", display: "grid", gap: 10 }}>
          <button type="button" onClick={() => { setScreen("login"); setSentOtp(""); }} style={{ width: "100%", padding: 14, borderRadius: 14, border: "none", background: "#10b981", color: "#022c22", fontWeight: 800, fontSize: 15, cursor: "pointer", boxShadow: "0 4px 14px rgba(16,185,129,0.4)" }}>🔑 Sign In to My Loft</button>
          <button type="button" onClick={() => { setScreen("register"); setSentOtp(""); }} style={{ width: "100%", padding: 13, borderRadius: 14, border: "1.5px solid rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.1)", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>✨ Create New Account (₹45 / 6 Months)</button>
          <div style={{ height: 1, background: "rgba(255,255,255,0.12)", margin: "4px 0" }} />
          <button type="button" onClick={() => { window.location.search = "?scores=1"; }} style={{ width: "100%", padding: 12, borderRadius: 14, border: "1px solid #fbbf24", background: "rgba(251,191,36,0.14)", color: "#fde68a", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>🏆 Watch Live Scoreboards (No Login)</button>
          <button type="button" onClick={handleInstall} style={{ width: "100%", padding: 10, borderRadius: 12, border: "none", background: "transparent", color: "#6ee7b7", fontSize: 12, fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}>📲 Install Full-Screen App on Phone</button>
        </div>
      </div>
    );
  }

  const isReg = screen === "register";
  return (
    <div style={{ minHeight: "100vh", background: "#e2ece5", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <div style={{ width: "100%", maxWidth: 370, background: "#fff", borderRadius: 26, overflow: "hidden", boxShadow: "0 12px 30px rgba(6,78,59,0.15)" }}>
        <AuthHeroSvg onBack={() => { setScreen("welcome"); setSentOtp(""); }} />
        <div style={{ padding: "8px 24px 24px", textAlign: "center" }}>
          <h2 style={{ margin: "0 0 4px", color: "#14532d", fontSize: 22 }}>{isReg ? "Register" : "Welcome Back"}</h2>
          <p style={{ margin: "0 0 14px", fontSize: 12, color: "#64748b" }}>{isReg ? "Pay ₹45 (6 Months) & verify 6-digit OTP" : "Enter Gmail to receive 6-digit OTP"}</p>
          {!sentOtp ? (
            <form onSubmit={(e) => handleSendOtp(e, isReg)} style={{ display: "grid", gap: 10 }}>
              {isReg && <input type="text" placeholder="👤 Full Name / Loft Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} required style={pillInput} />}
              <input type="email" placeholder="✉️ user@gmail.com *" value={email} onChange={(e) => setEmail(e.target.value)} required style={pillInput} />
              {isVipEmail && (
                <div style={{ background: "#ecfdf5", border: "1.5px solid #10b981", borderRadius: 12, padding: 10, fontSize: 12, fontWeight: 700, color: "#065f46" }}>
                  ⭐ VIP Free Access Approved — No ₹45 Payment Needed!
                </div>
              )}
              {isReg && !isVipEmail && <RegisterSubBox utr={utr} setUtr={setUtr} pillInput={pillInput} />}
              <button type="submit" disabled={loading} style={greenPill}>{loading ? "Checking & Sending OTP..." : "Send 6-Digit OTP"}</button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={{ display: "grid", gap: 10 }}>
              <input type="text" maxLength={6} placeholder="Enter 6-Digit OTP from Gmail *" value={userOtp} onChange={(e) => setUserOtp(e.target.value)} required style={{ ...pillInput, textAlign: "center", letterSpacing: 6, fontWeight: 800, fontSize: 18 }} />
              <button type="submit" disabled={loading} style={greenPill}>{loading ? "Verifying..." : "Verify & Open Loft"}</button>
              <button type="button" onClick={() => setSentOtp("")} style={{ background: "none", border: "none", color: "#15803d", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Change Gmail / Resend OTP</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}


  const handleLogoutClick = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      if (onLogout) onLogout();
      else signOut(getAuth());
    }
  };

  const cleanInput = { ...s.input, background: "#fff", color: "#0f172a" };
  const waitingApprovals = allUsers.filter((u) => u.paymentStatus === "pending" || (u.paymentStatus === "unpaid" && u.lastUtr));

  return (
    <div>
      {isAdmin && (
        <section style={{ ...s.card, marginBottom: 14, borderLeft: "4px solid #f59e0b", background: "#fffbeb" }}>
          <h3 style={{ margin: "0 0 8px", fontSize: 15, color: "#92400e" }}>
            💳 Pending ₹45 Membership Approvals ({waitingApprovals.length})
          </h3>
          {waitingApprovals.length === 0 ? (
            <div style={{ fontSize: 12, color: "#78350f" }}>No pending ₹45 payment requests right now.</div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {waitingApprovals.map((u) => {
                const dupMatches = allUsers.filter((other) => other.id !== u.id && other.lastUtr && other.lastUtr === u.lastUtr);
                return (
                  <div key={u.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, padding: 10, background: "#fff", borderRadius: 8, border: dupMatches.length ? "2px solid #dc2626" : "1px solid #fcd34d" }}>
                    <div>
                      <strong style={{ fontSize: 13, color: "#0f172a" }}>{u.ownerName || u.email}</strong>
                      <div style={{ fontSize: 11, color: "#475569" }}>{u.email}</div>
                      <div style={{ fontSize: 12, color: "#064e3b", marginTop: 2 }}>
                        UTR: <strong style={{ userSelect: "all" }}>{u.lastUtr}</strong>
                      </div>
                      {dupMatches.length > 0 && (
                        <div style={{ fontSize: 11, fontWeight: 800, color: "#dc2626", marginTop: 2 }}>
                          ⚠️ DUPLICATE UTR! Used by: {dupMatches.map((m) => m.email).join(", ")}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" onClick={() => handleApprove180Days(u)} style={{ ...s.greenBtn, padding: "7px 12px", fontSize: 12 }}>
                        ✅ 1-Tap Approve (180d)
                      </button>
                      <button type="button" onClick={() => handleRejectFakeUtr(u)} style={{ padding: "7px 10px", fontSize: 12, fontWeight: 700, borderRadius: 8, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", cursor: "pointer" }}>
                        ❌ Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {isAdmin && <AdminOrganiserBox />}
      {isAdmin && <AdminVipBox />}

      {isAdmin && (
        <section style={{ ...s.card, marginBottom: 16, borderColor: "#059669", background: "#ecfdf5" }}>
          <h3 style={{ margin: "0 0 8px", fontSize: 15, color: "#064e3b" }}>Give Free 6 Months (Existing Users)</h3>
          <form onSubmit={handleGrantFreeAccess} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input type="email" placeholder="Type user's Gmail address" value={freeEmail} onChange={(e) => setFreeEmail(e.target.value)} required style={{ ...cleanInput, flex: 2 }} />
            <button type="submit" disabled={granting} style={{ ...s.greenBtn, padding: "8px 14px", fontSize: 12 }}>{granting ? "Activating..." : "Give Free 6 Months (180d)"}</button>
          </form>
        </section>
      )}

      <section style={{ ...s.card, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, color: "#064e3b" }}>{ownerName || loftName || "My Loft Profile"}</h3>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{user?.email || user?.phoneNumber}</div>
            <div style={{ fontSize: 12, color: "#059669", fontWeight: 700, marginTop: 2 }}>{isAdmin ? "Admin Lifetime Access" : `Active Plan: ${daysRemaining} days left`}</div>
          </div>
          <span style={{ ...s.badge, background: "#059669", color: "#fff" }}>v{appVersion}</span>
        </div>

        <form onSubmit={handleSaveProfile} style={s.col}>
          <div><label style={s.label}>Loft Owner Name</label><input type="text" placeholder="Enter your full name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} style={cleanInput} /></div>
          <div><label style={s.label}>Loft Name</label><input type="text" placeholder="e.g., Royal High-Flyer Loft" value={loftName} onChange={(e) => setLoftName(e.target.value)} style={cleanInput} /></div>
          <div><label style={s.label}>Club / City</label><input type="text" placeholder="Enter your city or club name" value={clubCity} onChange={(e) => setClubCity(e.target.value)} style={cleanInput} /></div>
          <button type="submit" disabled={saving} style={s.greenBtn}>{saving ? "Saving..." : "Save Profile"}</button>
        </form>
      </section>

      <section style={{ ...s.card, marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>My Loft Summary</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>Roster Birds: <strong>{stats.rosterCount ?? 0}</strong></div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>Active Pairs: <strong>{stats.pairsCount ?? 0}</strong></div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>Baby Pigeons: <strong>{stats.babiesCount ?? 0}</strong></div>
          <div style={{ padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>Adult Pigeons: <strong>{stats.adultsCount ?? 0}</strong></div>
        </div>
      </section>

      <section style={s.card}>
        <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>App & Account</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {onCheckUpdate && <button type="button" onClick={onCheckUpdate} style={s.darkBtn}>Check for App Update</button>}
          <button type="button" onClick={handleLogoutClick} style={s.logoutBtn}>Logout Account</button>
        </div>
      </section>
    </div>
  );
}
