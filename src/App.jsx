import React, { useState, useEffect } from "react";
import { initializeApp } from "firebase/app";
import { getAuth, signOut, onAuthStateChanged } from "firebase/auth";
import { getFirestore, collection, addDoc, updateDoc, doc, getDoc, setDoc, query, where, onSnapshot, serverTimestamp } from "firebase/firestore";
import { s } from "./styles.js";
import { getBabies, getAgeDays, findPigeonDetails, checkMatingRelation } from "./pedigree.js";
import RecordsList from "./RecordsList.jsx";
import BirdsRoster from "./BirdsRoster.jsx";
import FlyingDashboard from "./FlyingDashboard.jsx";
import TournamentDashboard from "./TournamentDashboard.jsx";
import AuthScreen from "./AuthScreen.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import SubscriptionGate from "./SubscriptionGate.jsx";

const firebaseConfig = {
  apiKey: "AIzaSyActPxNdpNbE7KFBQH_2u_hzvhBW5J8coc",
  authDomain: "https://firebaseapp.com",
  projectId: "highflyerloft-dcecd",
  storageBucket: "highflyerloft-dcecd.firebasestorage.app",
  messagingSenderId: "146565013311",
  appId: "1:146565013311:web:c72c9c2524b49729763d8a",
  measurementId: "G-0V54SNQP29"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export default function App() {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [maleName, setMaleName] = useState("");
  const [femaleName, setFemaleName] = useState("");
  const [pairingDate, setPairingDate] = useState("");
  const [savedPairs, setSavedPairs] = useState([]);
  const [loftBirds, setLoftBirds] = useState([]);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("roster");
  const [mainTab, setMainTab] = useState("breeding");

  const APP_VERSION = "1.7";
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    fetch("/version.json?t=" + Date.now())
      .then((res) => res.json())
      .then((data) => {
        if (data.version && data.version !== APP_VERSION) setUpdateAvailable(true);
      })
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
      if (unsubProfile) unsubProfile();
      if (!u) return setUserProfile(null);

      const userRef = doc(db, "users", u.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          email: (u.email || "").toLowerCase(),
          phone: u.phoneNumber || "",
          role: "user",
          status: "active",
          paymentStatus: "unpaid",
          createdAt: serverTimestamp()
        });
      }
      unsubProfile = onSnapshot(userRef, (docSnap) => {
        if (docSnap.exists()) setUserProfile(docSnap.data());
      });
    });
    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const q1 = query(collection(db, "breeding_pairs"), where("loftId", "==", user.uid));
    const q2 = query(collection(db, "loft_birds"), where("loftId", "==", user.uid));
    const u1 = onSnapshot(q1, (snap) => setSavedPairs(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const u2 = onSnapshot(q2, (snap) => setLoftBirds(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    return () => { u1(); u2(); };
  }, [user]);

  const handleSavePair = async (e) => {
    e.preventDefault();
    if (!maleName.trim() || !femaleName.trim()) {
      return alert("Please enter both Male (Father) and Female (Mother) names.");
    }
    const finalDate = pairingDate || new Date().toISOString().slice(0, 10);
    await addDoc(collection(db, "breeding_pairs"), {
      loftId: user.uid,
      maleName: maleName.trim(),
      femaleName: femaleName.trim(),
      pairingDate: finalDate,
      babyNames: [],
      createdAt: serverTimestamp()
    });
    setMaleName("");
    setFemaleName("");
    setPairingDate("");
    setViewMode("all");
  };

  const handleDelete = async (id) => {
    if (window.confirm("Remove this pair from Active Pairs? All baby pigeons and adult birds from this pair will stay safely saved!")) {
      await updateDoc(doc(db, "breeding_pairs", id), {
        archived: true,
        endedDate: new Date().toISOString().slice(0, 10)
      });
    }
  };

  const handleSaveAdult = async (adultBird, selectedGender, makeBreeder) => {
    const parentPair = savedPairs.find((p) => p.id === adultBird.pairId);
    if (parentPair) {
      const updatedBabies = getBabies(parentPair).map((b, idx) =>
        idx === adultBird.babyIndex
          ? { ...b, gender: selectedGender, promotedToBreeder: makeBreeder ? true : Boolean(b.promotedToBreeder) }
          : b
      );
      await updateDoc(doc(db, "breeding_pairs", parentPair.id), { babyNames: updatedBabies });
    }
    const existingRosterBird = loftBirds.find((lb) => lb.name.toLowerCase() === adultBird.name.toLowerCase());
    if (existingRosterBird) {
      await updateDoc(doc(db, "loft_birds", existingRosterBird.id), { gender: selectedGender });
    } else if (makeBreeder) {
      await addDoc(collection(db, "loft_birds"), {
        loftId: user.uid,
        name: adultBird.name,
        gender: selectedGender,
        addedDate: new Date().toISOString().slice(0, 10),
        createdAt: serverTimestamp()
      });
    }
    if (makeBreeder) setViewMode("roster");
  };

  if (!user) return <AuthScreen auth={auth} />;
  if (!userProfile) return <div style={{ padding: 40, textAlign: "center" }}>Loading Loft Profile...</div>;
  if (userProfile?.status === "banned") {
    return (
      <div style={s.authBg}>
        <div style={s.authCard}>
          <h3 style={{ color: "#dc2626" }}>Account Suspended by Admin</h3>
          <button type="button" onClick={() => signOut(auth)} style={s.darkBtn}>Logout</button>
        </div>
      </div>
    );
  }

  const isAdmin = userProfile?.role === "admin";
  const expiryMs = userProfile?.subscriptionExpiryMs
    ? Number(userProfile.subscriptionExpiryMs)
    : userProfile?.subscriptionExpiry
    ? new Date(userProfile.subscriptionExpiry).getTime()
    : 0;
  const daysRemaining = expiryMs > Date.now() ? Math.ceil((expiryMs - Date.now()) / (1000 * 60 * 60 * 24)) : 0;
  const isGiftOrPaid = userProfile?.paymentStatus === "free_admin_gift" || userProfile?.paymentStatus === "paid";
  const hasActivePlan = isAdmin || daysRemaining > 0 || (isGiftOrPaid && !expiryMs);

  if (!hasActivePlan) {
    return <SubscriptionGate user={user} userProfile={userProfile} onLogout={() => signOut(auth)} />;
  }


  const activePairs = savedPairs.filter((p) => !p.archived);
  const rosterMales = loftBirds.filter((b) => b.gender === "Male");
  const rosterFemales = loftBirds.filter((b) => b.gender === "Female");
  const pedigreeMatches = findPigeonDetails(search, savedPairs, loftBirds);
  const relationAlert = checkMatingRelation(maleName, femaleName, savedPairs);
  const allOffspring = savedPairs.flatMap((p) =>
    getBabies(p).map((b, idx) => ({
      ...b,
      pairId: p.id,
      babyIndex: idx,
      father: p.maleName,
      mother: p.femaleName,
      ageDays: getAgeDays(b.comeDate)
    }))
  );
  const moultingBabies = allOffspring.filter((b) => b.ageDays === null || b.ageDays <= 104);
  const adultPigeons = allOffspring.filter((b) => b.ageDays !== null && b.ageDays > 104 && !b.promotedToBreeder);
  const cardStyle = (mode) => ({ ...s.statCard, cursor: "pointer", border: viewMode === mode ? "2px solid #059669" : "1px solid #e2e8f0", background: viewMode === mode ? "#ecfdf5" : "#fff" });

  return (
    <div style={s.pageBg}>
      {updateAvailable && (
        <div style={{ background: "#f59e0b", color: "#fff", padding: "10px 16px", textAlign: "center", fontWeight: 700, fontSize: 14, display: "flex", justifyContent: "center", alignItems: "center", gap: 12 }}>
          <span>New App Version Available!</span>
          <button type="button" onClick={handleAppUpdate} style={{ background: "#064e3b", color: "#fff", border: "none", padding: "6px 14px", borderRadius: 6, fontWeight: 700, cursor: "pointer" }}>
            Update Now
          </button>
        </div>
      )}

      <div style={s.tabBar}>
        <div style={s.tabInner}>
          <span onClick={() => setMainTab("breeding")} style={{ ...(mainTab === "breeding" ? s.activeTab : s.offTab), cursor: "pointer" }}>1. Breeding Setup</span>
          <span onClick={() => setMainTab("flying")} style={{ ...(mainTab === "flying" ? s.activeTab : s.offTab), cursor: "pointer" }}>2. Pigeon Flying (500+)</span>
          <span onClick={() => setMainTab("tourney")} style={{ ...(mainTab === "tourney" ? s.activeTab : s.offTab), cursor: "pointer" }}>3. Tournaments (60 Lofts)</span>
          <span onClick={() => setMainTab("admin")} style={{ ...(mainTab === "admin" ? s.activeTab : s.offTab), cursor: "pointer" }}>4. My Profile</span>
        </div>
      </div>

      <main style={s.container}>
        {mainTab === "flying" && <FlyingDashboard userId={user.uid} />}
        {mainTab === "tourney" && <TournamentDashboard user={{ ...user, email: user.phoneNumber || user.email }} />}
        {mainTab === "admin" && (
          <AdminDashboard
            user={user}
            userProfile={userProfile}
            onLogout={() => signOut(auth)}
            appVersion={APP_VERSION}
            onCheckUpdate={handleAppUpdate}
            daysRemaining={daysRemaining}
            stats={{
              rosterCount: loftBirds.length,
              pairsCount: activePairs.length,
              babiesCount: moultingBabies.length,
              adultsCount: adultPigeons.length
            }}
          />
        )}
        {mainTab === "breeding" && (
          <>
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", background: "#fff", border: "1px solid #059669", borderRadius: 8, padding: "4px 10px" }}>
                <span style={{ fontSize: 13, marginRight: 6, color: "#059669" }}>🔍</span>
                <input
                  type="text"
                  placeholder="Type name of pigeon / ring number"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ border: "none", outline: "none", width: "100%", fontSize: 13, padding: "4px 0", background: "transparent", color: "#0f172a" }}
                />
                {search && (
                  <button type="button" onClick={() => setSearch("")} style={{ border: "none", background: "transparent", color: "#64748b", fontWeight: 700, cursor: "pointer" }}>
                    ✕
                  </button>
                )}
              </div>

              {search.trim() !== "" && pedigreeMatches.length === 0 && (
                <div style={{ marginTop: 6, padding: 8, background: "#fff", borderRadius: 8, fontSize: 12, color: "#64748b", border: "1px solid #e2e8f0" }}>
                  No pigeon found matching "{search}".
                </div>
              )}

              {pedigreeMatches.map((m, idx) => (
                <div key={m.uniqueKey || idx} style={{ ...s.pedigreeBox, marginTop: 8, borderColor: m.isBreeding ? "#ef4444" : "#059669", color: "#0f172a" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                    <strong style={{ color: "#064e3b", fontSize: 14 }}>{m.name} ({m.gender})</strong>
                    <span style={{ ...s.ageBadge, background: m.isBreeding ? "#dc2626" : "#059669" }}>{m.statusBadge}</span>
                  </div>
                  <div style={{ fontSize: 12, marginTop: 4 }}>
                    <strong>Father:</strong> {m.father} | <strong>Mother:</strong> {m.mother} | <strong>Date:</strong> {m.comeDate || "N/A"}
                  </div>
                  {m.children && m.children.length > 0 && (
                    <div style={{ fontSize: 12, marginTop: 4, color: "#0369a1" }}><strong>Offspring:</strong> {m.children.join(", ")}</div>
                  )}
                  {m.fullSiblings?.length > 0 && (
                    <div style={{ fontSize: 12, marginTop: 4, color: "#065f46" }}><strong>Full Siblings:</strong> {m.fullSiblings.join(", ")}</div>
                  )}
                  {m.halfSiblings?.length > 0 && (
                    <div style={{ fontSize: 12, marginTop: 4, color: "#b45309" }}><strong>Half Siblings:</strong> {m.halfSiblings.join(" | ")}</div>
                  )}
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

                {relationAlert && (
                  <div style={{ padding: "8px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, background: relationAlert.startsWith("SAFE") ? "#ecfdf5" : "#fef3c7", color: relationAlert.startsWith("SAFE") ? "#065f46" : "#b45309" }}>
                    {relationAlert}
                  </div>
                )}

                <div>
                  <label style={s.label}>Pairing Date</label>
                  <input type="date" value={pairingDate} onChange={(e) => setPairingDate(e.target.value)} style={s.input} />
                </div>

                <button type="submit" style={s.greenBtn}>Save Breeding Pair</button>
              </form>
            </section>

            {viewMode === "roster" ? (
              <BirdsRoster userId={user.uid} loftBirds={loftBirds} savedPairs={savedPairs} />
            ) : (
              <RecordsList viewMode={viewMode} savedPairs={activePairs} moultingBabies={moultingBabies} adultPigeons={adultPigeons} onDelete={handleDelete} onSaveAdult={handleSaveAdult} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
