import React, { useState, useEffect, Suspense, lazy } from "react";
import { initializeApp } from "firebase/app";
import { getAuth, signOut, onAuthStateChanged } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, collection, addDoc, updateDoc, doc, getDoc, getDocs, setDoc, query, where, onSnapshot, serverTimestamp } from "firebase/firestore";
import { s } from "./styles.js";
import { getBabies, getAgeDays, findPigeonDetails, checkMatingRelation } from "./pedigree.js";
import RecordsList from "./RecordsList.jsx";
import BirdsRoster from "./BirdsRoster.jsx";
import SideDrawer from "./SideDrawer.jsx";
import ErrorCatcher from "./ErrorCatcher.jsx";

const FlyingDashboard = lazy(() => import("./FlyingDashboard.jsx"));
const TournamentDashboard = lazy(() => import("./TournamentDashboard.jsx"));
const AuthScreen = lazy(() => import("./AuthScreen.jsx"));
const AdminDashboard = lazy(() => import("./AdminDashboard.jsx"));
const SubscriptionGate = lazy(() => import("./SubscriptionGate.jsx"));
const PublicScoreboard = lazy(() => import("./PublicScoreboard.jsx"));

const firebaseConfig = {
  apiKey: "AIzaSyActPxNdpNbE7KFBQH_2u_hzvhBW5J8coc",
  authDomain: "highflyerloft-dcecd" + ".firebaseapp.com",
  projectId: "highflyerloft-dcecd",
  storageBucket: "highflyerloft-dcecd.firebasestorage.app",
  messagingSenderId: "146565013311",
  appId: "1:146565013311:web:c72c9c2524b49729763d8a",
  measurementId: "G-0V54SNQP29"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = initializeFirestore(app, { localCache: persistentLocalCache() });

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem("hflp_cached_user")); } catch { return null; }
  });
  const [authLoading, setAuthLoading] = useState(() => !window.localStorage.getItem("hflp_cached_user"));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem("hflp_cached_profile")); } catch { return null; }
  });
  const [dynamicVips, setDynamicVips] = useState([]);
  const [maleName, setMaleName] = useState("");
  const [femaleName, setFemaleName] = useState("");
  const [pairingDate, setPairingDate] = useState("");
  const [savedPairs, setSavedPairs] = useState([]);
  const [loftBirds, setLoftBirds] = useState([]);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("roster");
  const [mainTab, setMainTab] = useState("breeding");
  const APP_VERSION = "2.2";
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    fetch("/version.json?t=" + Date.now())
      .then((res) => res.json())
      .then((data) => { if (data.version && data.version !== APP_VERSION) setUpdateAvailable(true); })
      .catch(() => {});
  }, []);

  const handleAppUpdate = async () => {
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    }
    window.location.reload(true);
  };

  useEffect(() => {
    let unsubProfile = null;
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthLoading(false);
      if (unsubProfile) unsubProfile();
      if (!u) {
        window.localStorage.removeItem("hflp_cached_user");
        window.localStorage.removeItem("hflp_cached_profile");
        return setUserProfile(null);
      }
      window.localStorage.setItem("hflp_cached_user", JSON.stringify({ uid: u.uid, email: u.email, displayName: u.displayName || "", phoneNumber: u.phoneNumber || "" }));

      let deviceId = window.localStorage.getItem("hflp_device_id");
      if (!deviceId) {
        deviceId = "DEV_" + Math.random().toString(36).slice(2) + Date.now();
        window.localStorage.setItem("hflp_device_id", deviceId);
      }
      const userRef = doc(db, "users", u.uid);
      const isFreshLogin = window.localStorage.getItem("hflp_new_login") === "1";
      window.localStorage.removeItem("hflp_new_login");


                                               try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const cleanMail = (u.email || "").toLowerCase();
          const oldSnap = await getDocs(query(collection(db, "users"), where("email", "==", cleanMail)));
          const oldDoc = !oldSnap.empty ? oldSnap.docs[0] : null;
          const oldData = oldDoc ? oldDoc.data() : null;
          const savedUtr = window.localStorage.getItem("hflp_utr") || "";
          const savedName = window.localStorage.getItem("hflp_name") || u.displayName || "";
          window.localStorage.removeItem("hflp_utr");
          window.localStorage.removeItem("hflp_name");
          await setDoc(userRef, {
            email: cleanMail, ownerName: oldData?.ownerName || savedName, loftName: oldData?.loftName || "",
            clubCity: oldData?.clubCity || "", legacyUid: oldDoc ? oldDoc.id : "", role: "user", status: "active",
            paymentStatus: oldData?.paymentStatus || (savedUtr ? "pending" : "unpaid"),
            subscriptionExpiryMs: oldData?.subscriptionExpiryMs || 0, lastUtr: savedUtr || oldData?.lastUtr || "",
            activeSessionId: deviceId, createdAt: serverTimestamp()
          });
        } else if (isFreshLogin || !snap.data().activeSessionId) {
          await updateDoc(userRef, { activeSessionId: deviceId });
        }
      } catch (err) { console.error(err); }

      unsubProfile = onSnapshot(userRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.activeSessionId && data.activeSessionId !== deviceId && !isFreshLogin) {
            alert("You were logged out because this Gmail was signed in on another device.");
            signOut(auth);
            return;
          }
          setUserProfile(data);
          window.localStorage.setItem("hflp_cached_profile", JSON.stringify(data));
        } else {
          setUserProfile({ email: u.email, role: "user", status: "active", paymentStatus: "unpaid" });
        }
      });
    });
    return () => { unsubAuth(); if (unsubProfile) unsubProfile(); };
  }, []);

  useEffect(() => {
    if (!user || !userProfile) return;
    const ids = Array.from(new Set([user.uid, userProfile.legacyUid].filter(Boolean)));
    const q1 = query(collection(db, "breeding_pairs"), where("loftId", "in", ids));
    const q2 = query(collection(db, "loft_birds"), where("loftId", "in", ids));
    const u1 = onSnapshot(q1, (snap) => setSavedPairs(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const u2 = onSnapshot(q2, (snap) => setLoftBirds(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const u3 = onSnapshot(doc(db, "settings", "vip_access"), (snap) => { if (snap.exists()) setDynamicVips(snap.data().emails || []); });
    return () => { u1(); u2(); u3(); };
  }, [user, userProfile]);

  const handleSavePair = async (e) => {
    e.preventDefault();
    if (!maleName.trim() || !femaleName.trim()) return alert("Please enter both Male (Father) and Female (Mother) names.");
    const finalDate = pairingDate || new Date().toISOString().slice(0, 10);
    await addDoc(collection(db, "breeding_pairs"), {
      loftId: user.uid, maleName: maleName.trim(), femaleName: femaleName.trim(),
      pairingDate: finalDate, babyNames: [], createdAt: serverTimestamp()
    });
    setMaleName(""); setFemaleName(""); setPairingDate(""); setViewMode("all");
  };

  const handleDelete = async (id) => {
    if (window.confirm("Remove this pair from Active Pairs? All baby pigeons and adult birds from this pair will stay safely saved!")) {
      await updateDoc(doc(db, "breeding_pairs", id), { archived: true, endedDate: new Date().toISOString().slice(0, 10) });
    }
  };

  const handleSaveAdult = async (adultBird, selectedGender, makeBreeder) => {
    const parentPair = savedPairs.find((p) => p.id === adultBird.pairId);
    if (parentPair) {
      const updatedBabies = getBabies(parentPair).map((b, idx) =>
        idx === adultBird.babyIndex ? { ...b, gender: selectedGender, promotedToBreeder: makeBreeder ? true : Boolean(b.promotedToBreeder) } : b
      );
      await updateDoc(doc(db, "breeding_pairs", parentPair.id), { babyNames: updatedBabies });
    }
    const existingRosterBird = loftBirds.find((lb) => lb.name.toLowerCase() === adultBird.name.toLowerCase());
    if (existingRosterBird) {
      await updateDoc(doc(db, "loft_birds", existingRosterBird.id), { gender: selectedGender });
    } else if (makeBreeder) {
      await addDoc(collection(db, "loft_birds"), {
        loftId: user.uid, name: adultBird.name, gender: selectedGender,
        addedDate: new Date().toISOString().slice(0, 10), createdAt: serverTimestamp()
      });
    }
    if (makeBreeder) setViewMode("roster");
  };


  const fallback = <div style={{ padding: 40, textAlign: "center", fontWeight: "bold", color: "#064e3b" }}>🕊️ Loading High-Flyer Loft...</div>;
  const params = new URLSearchParams(window.location.search);
  const publicTourneyId = params.get("live");
  if (publicTourneyId || params.get("scores")) return <ErrorCatcher><Suspense fallback={fallback}><PublicScoreboard initialId={publicTourneyId} db={db} /></Suspense></ErrorCatcher>;

  if (authLoading) return fallback;
  if (!user) return <Suspense fallback={fallback}><AuthScreen auth={auth} /></Suspense>;
  if (!userProfile) return fallback;
  if (userProfile?.status === "banned") {
    return (
      <div style={s.authBg}><div style={s.authCard}><h3 style={{ color: "#dc2626" }}>Account Suspended by Admin</h3>
        <button type="button" onClick={() => signOut(auth)} style={s.darkBtn}>Logout</button>
      </div></div>
    );
  }

  const myEmailLower = (user.email || "").toLowerCase().trim();
  const isVipEmail = dynamicVips.includes(myEmailLower);
  const isAdmin = userProfile?.role === "admin" || myEmailLower === "zoho5780@gmail.com";
  const expiryMs = userProfile?.subscriptionExpiryMs ? Number(userProfile.subscriptionExpiryMs) : userProfile?.subscriptionExpiry ? new Date(userProfile.subscriptionExpiry).getTime() : 0;
  const daysRemaining = expiryMs > Date.now() ? Math.ceil((expiryMs - Date.now()) / (1000 * 60 * 60 * 24)) : 0;
  const isGiftOrPaid = userProfile?.paymentStatus === "free_admin_gift" || userProfile?.paymentStatus === "paid";
  const hasActivePlan = isAdmin || isVipEmail || daysRemaining > 0 || (isGiftOrPaid && !expiryMs);
  if (!hasActivePlan) return <Suspense fallback={fallback}><SubscriptionGate user={user} userProfile={userProfile} onLogout={() => signOut(auth)} /></Suspense>;

  const activePairs = savedPairs.filter((p) => !p.archived);
  const rosterMales = loftBirds.filter((b) => b.gender === "Male");
  const rosterFemales = loftBirds.filter((b) => b.gender === "Female");
  const pedigreeMatches = findPigeonDetails(search, savedPairs, loftBirds);
  const relationAlert = checkMatingRelation(maleName, femaleName, savedPairs);
  const allOffspring = savedPairs.flatMap((p) => getBabies(p).map((b, idx) => ({ ...b, pairId: p.id, babyIndex: idx, father: p.maleName, mother: p.femaleName, ageDays: getAgeDays(b.comeDate) })));
  const moultingBabies = allOffspring.filter((b) => b.ageDays === null || b.ageDays <= 104);
  const adultPigeons = allOffspring.filter((b) => b.ageDays !== null && b.ageDays > 104 && !b.promotedToBreeder);
  const cardStyle = (mode) => ({ ...s.statCard, cursor: "pointer", border: viewMode === mode ? "2px solid #059669" : "1px solid #e2e8f0", background: viewMode === mode ? "#ecfdf5" : "#fff" });
  const navBtnStyle = (tab) => ({ flex: 1, padding: "10px 8px", borderRadius: 8, border: mainTab === tab ? "2px solid #059669" : "1px solid #cbd5e1", background: mainTab === tab ? "#059669" : "#fff", color: mainTab === tab ? "#fff" : "#0f172a", fontWeight: 700, fontSize: 12, cursor: "pointer" });

  return (
    <div style={s.pageBg}>
      {updateAvailable && (
        <div style={{ background: "#f59e0b", color: "#fff", padding: "10px 16px", textAlign: "center", fontWeight: 700, fontSize: 14, display: "flex", justifyContent: "center", alignItems: "center", gap: 12 }}>
          <span>New App Version Available!</span>
          <button type="button" onClick={handleAppUpdate} style={{ background: "#fff", color: "#b45309", border: "none", padding: "4px 10px", borderRadius: 6, fontWeight: 700, cursor: "pointer" }}>Update Now</button>
        </div>
      )}

      <header style={{ background: "#064e3b", color: "#fff", padding: "12px 16px" }}>
        <div style={{ maxWidth: 960, margin: "0 auto", display: "flex", alignItems: "center" }}>
          <button type="button" onClick={() => setDrawerOpen(true)} style={{ ...s.logoutBtn, background: "rgba(255,255,255,0.16)", color: "#fff", borderColor: "rgba(255,255,255,0.3)", padding: "6px 12px", fontSize: 14 }}>☰ Menu</button>
        </div>
      </header>

      <main style={{ maxWidth: 960, margin: "0 auto", padding: "14px 12px" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          <button type="button" onClick={() => setMainTab("breeding")} style={navBtnStyle("breeding")}>Breeding Loft</button>
          <button type="button" onClick={() => setMainTab("flying")} style={navBtnStyle("flying")}>Pigeon Flying</button>
          <button type="button" onClick={() => setMainTab("tournament")} style={navBtnStyle("tournament")}>Live Tournament</button>
          {isAdmin && <button type="button" onClick={() => setMainTab("admin")} style={navBtnStyle("admin")}>Admin Panel</button>}
        </div>

        <Suspense fallback={fallback}>
          {mainTab === "admin" && isAdmin && <AdminDashboard user={user} userProfile={{ ...userProfile, role: "admin" }} appVersion={APP_VERSION} onCheckUpdate={handleAppUpdate} />}
          {mainTab === "flying" && <ErrorCatcher><FlyingDashboard userId={user.uid} legacyUid={userProfile?.legacyUid || ""} /></ErrorCatcher>}
          {mainTab === "tournament" && <ErrorCatcher><TournamentDashboard user={user} userProfile={userProfile} /></ErrorCatcher>}
        </Suspense>

        {mainTab === "breeding" && (
          <>
            <div style={{ ...s.card, marginBottom: 14 }}>
              <input type="text" placeholder="Search pigeon name or ring to check pedigree & siblings..." value={search} onChange={(e) => setSearch(e.target.value)} style={s.input} />
              {pedigreeMatches.map((m, idx) => (
                <div key={m.uniqueKey || idx} style={{ ...s.pedigreeBox, marginTop: 8, borderColor: m.isBreeding ? "#ef4444" : "#059669", color: "#0f172a" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                    <strong style={{ color: "#064e3b", fontSize: 14 }}>{m.name} ({m.gender})</strong>
                    <span style={{ ...s.ageBadge, background: m.isBreeding ? "#dc2626" : "#059669" }}>{m.statusBadge}</span>
                  </div>
                  <div style={{ fontSize: 12, marginTop: 4 }}><strong>Father:</strong> {m.father} | <strong>Mother:</strong> {m.mother} | <strong>Date:</strong> {m.comeDate || "N/A"}</div>
                  {m.children?.length > 0 && <div style={{ fontSize: 12, marginTop: 4, color: "#0369a1" }}><strong>Offspring:</strong> {m.children.join(", ")}</div>}
                  {m.fullSiblings?.length > 0 && <div style={{ fontSize: 12, marginTop: 4, color: "#065f46" }}><strong>Full Siblings:</strong> {m.fullSiblings.join(", ")}</div>}
                  {m.halfSiblings?.length > 0 && <div style={{ fontSize: 12, marginTop: 4, color: "#b45309" }}><strong>Half Siblings:</strong> {m.halfSiblings.join(" | ")}</div>}
                </div>
              ))}
            </div>

            <div style={s.statsGrid}>
              <div onClick={() => setViewMode("roster")} style={cardStyle("roster")}><div style={s.statLabel}>Males & Females</div><div style={{ ...s.statVal, fontSize: 18, marginTop: 8 }}>View Roster</div></div>
              <div onClick={() => setViewMode("all")} style={cardStyle("all")}><div style={s.statLabel}>Active Pairs</div><div style={s.statVal}>{activePairs.length}</div></div>
              <div onClick={() => setViewMode("babies")} style={cardStyle("babies")}><div style={s.statLabel}>Baby Pigeons (0-104d)</div><div style={{ ...s.statVal, color: "#0284c7" }}>{moultingBabies.length}</div></div>
              <div onClick={() => setViewMode("adults")} style={cardStyle("adults")}><div style={s.statLabel}>Adult Pigeons (&gt;104d)</div><div style={{ ...s.statVal, color: "#059669" }}>{adultPigeons.length}</div></div>
            </div>

            <section style={s.card}>
              <h3 style={{ margin: "0 0 12px" }}>+ New Breeding Pair</h3>
              <form onSubmit={handleSavePair} style={s.col}>
                <div style={s.row}>
                  <input type="text" list="male-roster-list" placeholder="Male (Father) Name / Ring" value={maleName} onChange={(e) => setMaleName(e.target.value)} style={s.input} />
                  <datalist id="male-roster-list">{rosterMales.map((b, i) => <option key={b.id || i} value={b.name} />)}</datalist>
                  <input type="text" list="female-roster-list" placeholder="Female (Mother) Name / Ring" value={femaleName} onChange={(e) => setFemaleName(e.target.value)} style={s.input} />
                  <datalist id="female-roster-list">{rosterFemales.map((b, i) => <option key={b.id || i} value={b.name} />)}</datalist>
                </div>
                {relationAlert && <div style={{ padding: "8px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, background: relationAlert.startsWith("SAFE") ? "#ecfdf5" : "#fef3c7", color: relationAlert.startsWith("SAFE") ? "#065f46" : "#b45309" }}>{relationAlert}</div>}
                <div><label style={s.label}>Pairing Date</label><input type="date" value={pairingDate} onChange={(e) => setPairingDate(e.target.value)} style={s.input} /></div>
                <button type="submit" style={s.greenBtn}>Save Breeding Pair</button>
              </form>
            </section>

            {viewMode === "roster" ? <BirdsRoster userId={user.uid} loftBirds={loftBirds} savedPairs={savedPairs} /> : <RecordsList viewMode={viewMode} savedPairs={activePairs} moultingBabies={moultingBabies} adultPigeons={adultPigeons} onDelete={handleDelete} onSaveAdult={handleSaveAdult} />}
          </>
        )}
      </main>

      <SideDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} user={user} userProfile={{ ...userProfile, role: isAdmin ? "admin" : userProfile?.role }} mainTab={mainTab} setMainTab={setMainTab} onLogout={() => signOut(auth)} />
    </div>
  );
}
