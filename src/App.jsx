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
  const APP_VERSION = "2.3";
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
    if (makeBreeder) {
      await addDoc(collection(db, "loft_birds"), {
        loftId: user.uid, name: adultBird.name, gender: selectedGender,
        ringNo: adultBird.ringNo || "", pairId: adultBird.pairId || "", createdAt: serverTimestamp()
      });
    }
  };

  if (new URLSearchParams(window.location.search).get("scores") === "1" || new URLSearchParams(window.location.search).get("live")) {
    return (
      <ErrorCatcher>
        <Suspense fallback={<div style={s.pageBg}>Loading Scoreboard...</div>}>
          <PublicScoreboard initialId={new URLSearchParams(window.location.search).get("live")} db={db} />
        </Suspense>
      </ErrorCatcher>
    );
  }

  if (authLoading) return <div style={s.authBg}>Loading Loft...</div>;
  if (!user) return <ErrorCatcher><Suspense fallback={<div style={s.authBg}>Loading...</div>}><AuthScreen auth={auth} /></Suspense></ErrorCatcher>;

  const cleanEmail = (user.email || "").toLowerCase();
  const isAdmin = userProfile?.role === "admin" || cleanEmail === "zoho5780@gmail.com";
  const isVip = isAdmin || dynamicVips.map((m) => m.toLowerCase().trim()).includes(cleanEmail);
  const expiryMs = Number(userProfile?.subscriptionExpiryMs || 0);
  const isPaidActive = ["paid", "free_admin_gift"].includes(userProfile?.paymentStatus) && expiryMs > Date.now();
  const daysRemaining = expiryMs > Date.now() ? Math.ceil((expiryMs - Date.now()) / (1000 * 60 * 60 * 24)) : 0;

  if (!isVip && !isPaidActive) {
    return (
      <ErrorCatcher>
        <Suspense fallback={<div style={s.authBg}>Loading Membership...</div>}>
          <SubscriptionGate user={user} userProfile={userProfile} onLogout={() => signOut(auth)} />
        </Suspense>
      </ErrorCatcher>
    );
  }

  const activePairs = savedPairs.filter((p) => !p.archived);

  return (
    <ErrorCatcher>
      <div style={s.pageBg}>
        {updateAvailable && (
          <div style={{ background: "#f59e0b", color: "#0f172a", padding: "8px 12px", textAlign: "center", fontSize: 12, fontWeight: 800 }}>
            New App Version Available! <button type="button" onClick={handleAppUpdate} style={{ marginLeft: 8, padding: "4px 10px", borderRadius: 6, border: "none", background: "#0f172a", color: "#fff", fontWeight: 700, cursor: "pointer" }}>Update Now</button>
          </div>
        )}
        <header style={s.topBar}>
          <button type="button" onClick={() => setDrawerOpen(true)} style={s.menuBtn}>☰</button>
          <strong style={{ fontSize: 15 }}>🕊️ {userProfile?.loftName || "High-Flyer Loft Pro"}</strong>
          <span style={{ fontSize: 11, opacity: 0.9 }}>{isAdmin ? "ADMIN" : `${daysRemaining}d`}</span>
        </header>

        <SideDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} mainTab={mainTab} setMainTab={setMainTab} isAdmin={isAdmin} userEmail={user.email} onLogout={() => signOut(auth)} />

        <main style={s.mainWrap}>
          <Suspense fallback={<div style={s.card}>Loading...</div>}>
            {mainTab === "tournaments" && <TournamentDashboard user={user} userProfile={userProfile} />}
            {mainTab === "flying" && <FlyingDashboard user={user} db={db} loftBirds={loftBirds} />}
            {mainTab === "admin" && <AdminDashboard user={user} userProfile={userProfile} onLogout={() => signOut(auth)} appVersion={APP_VERSION} onCheckUpdate={handleAppUpdate} daysRemaining={daysRemaining} />}
            {mainTab === "breeding" && (
              <>
                <div style={{ ...s.card, display: "flex", gap: 6, marginBottom: 12 }}>
                  <button type="button" style={viewMode === "roster" ? s.greenBtn : s.darkBtn} onClick={() => setViewMode("roster")}>🕊️ Roster ({loftBirds.length})</button>
                  <button type="button" style={viewMode === "all" ? s.greenBtn : s.darkBtn} onClick={() => setViewMode("all")}>💑 Pairs ({activePairs.length})</button>
                </div>
                {viewMode === "roster" ? (
                  <BirdsRoster user={user} db={db} birds={loftBirds} pairs={savedPairs} checkRelation={(m, f) => checkMatingRelation(m, f, savedPairs, loftBirds)} />
                ) : (
                  <>
                    <form onSubmit={handleSavePair} style={{ ...s.card, marginBottom: 12 }}>
                      <h3 style={{ margin: "0 0 8px", fontSize: 14 }}>+ New Breeding Pair</h3>
                      <div style={s.row}>
                        <input style={s.input} placeholder="Male (Father) *" value={maleName} onChange={(e) => setMaleName(e.target.value)} required />
                        <input style={s.input} placeholder="Female (Mother) *" value={femaleName} onChange={(e) => setFemaleName(e.target.value)} required />
                        <input type="date" style={s.input} value={pairingDate} onChange={(e) => setPairingDate(e.target.value)} />
                      </div>
                      <button type="submit" style={{ ...s.greenBtn, marginTop: 8 }}>Save Pair</button>
                    </form>
                    <RecordsList pairs={activePairs} search={search} setSearch={setSearch} db={db} onDelete={handleDelete} onSaveAdult={handleSaveAdult} findDetails={(name) => findPigeonDetails(name, savedPairs, loftBirds)} />
                  </>
                )}
              </>
            )}
          </Suspense>
        </main>
      </div>
    </ErrorCatcher>
  );
}
