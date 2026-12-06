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
import PigeonLogo from "./PigeonLogo.jsx";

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
  const [babyInput, setBabyInput] = useState("");
  const [babyDate, setBabyDate] = useState("");
  const [babyList, setBabyList] = useState([]);
  const [savedPairs, setSavedPairs] = useState([]);
  const [loftBirds, setLoftBirds] = useState([]);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("roster");
  const [mainTab, setMainTab] = useState("breeding");

  const APP_VERSION = "1.1";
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
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) return setUserProfile(null);
      const userRef = doc(db, "users", u.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const profile = { email: u.email || "", phone: u.phoneNumber || "", role: "user", status: "active", createdAt: serverTimestamp() };
        await setDoc(userRef, profile);
        setUserProfile(profile);
      } else {
        setUserProfile(snap.data());
      }
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    const q1 = query(collection(db, "breeding_pairs"), where("loftId", "==", user.uid));
    const q2 = query(collection(db, "loft_birds"), where("loftId", "==", user.uid));
    const u1 = onSnapshot(q1, (snap) => setSavedPairs(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const u2 = onSnapshot(q2, (snap) => setLoftBirds(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    return () => { u1(); u2(); };
  }, [user]);

  const handleAddBaby = () => {
    if (!babyInput.trim()) return alert("Enter baby name or ring no.");
    setBabyList([...babyList, { name: babyInput.trim(), comeDate: babyDate || "" }]);
    setBabyInput("");
    setBabyDate("");
  };

  const handleSavePair = async (e) => {
    e.preventDefault();
    if (!maleName.trim() || !femaleName.trim()) return alert("Please enter both Male and Female names.");
    const finalDate = pairingDate || new Date().toISOString().slice(0, 16);
    const finalBabies = babyInput.trim() ? [...babyList, { name: babyInput.trim(), comeDate: babyDate || "" }] : babyList;
    await addDoc(collection(db, "breeding_pairs"), {
      loftId: user.uid,
      maleName: maleName.trim(),
      femaleName: femaleName.trim(),
      pairingDate: finalDate,
      babyNames: finalBabies,
      createdAt: serverTimestamp()
    });
    setMaleName("");
    setFemaleName("");
    setPairingDate("");
    setBabyInput("");
    setBabyDate("");
    setBabyList([]);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Remove this pair from Active Pairs? All baby pigeons and adult birds from this pair will stay safely saved!")) {
      await updateDoc(doc(db, "breeding_pairs", id), {
        archived: true,
        endedDate: new Date().toISOString().slice(0, 10)
      });
    }
  };

  const handleAssignAdultGender = async (adultBird, selectedGender) => {
    const parentPair = savedPairs.find((p) => p.id === adultBird.pairId);
    if (parentPair) {
      const updatedBabies = getBabies(parentPair).map((b, idx) =>
        idx === adultBird.babyIndex ? { ...b, gender: selectedGender } : b
      );
      await updateDoc(doc(db, "breeding_pairs", parentPair.id), { babyNames: updatedBabies });
    }
    const existingRosterBird = loftBirds.find((lb) => lb.name.toLowerCase() === adultBird.name.toLowerCase());
    if (existingRosterBird) {
      await updateDoc(doc(db, "loft_birds", existingRosterBird.id), { gender: selectedGender });
    } else {
      await addDoc(collection(db, "loft_birds"), {
        loftId: user.uid,
        name: adultBird.name,
        gender: selectedGender,
        addedDate: adultBird.comeDate || new Date().toISOString().slice(0, 10),
        createdAt: serverTimestamp()
      });
    }
  };

  if (!user) return <AuthScreen auth={auth} />;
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
  const activePairs = savedPairs.filter((p) => !p.archived);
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
  const adultPigeons = allOffspring.filter((b) => b.ageDays !== null && b.ageDays > 104);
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

      <header style={s.navbar}>
        <div style={s.navInner}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <PigeonLogo size={42} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 18 }}>HIGH-FLYER LOFT {isAdmin && "(ADMIN)"}</div>
              <div style={{ fontSize: 12, color: "#a7f3d0" }}>{user.phoneNumber || user.email}</div>
            </div>
          </div>
          <button type="button" onClick={() => signOut(auth)} style={s.logoutBtn}>Logout</button>
        </div>
      </header>

      <div style={s.tabBar}>
        <div style={s.tabInner}>
          <span onClick={() => setMainTab("breeding")} style={{ ...(mainTab === "breeding" ? s.activeTab : s.offTab), cursor: "pointer" }}>1. Breeding Setup</span>
          <span onClick={() => setMainTab("flying")} style={{ ...(mainTab === "flying" ? s.activeTab : s.offTab), cursor: "pointer" }}>2. Pigeon Flying (500+)</span>
          <span onClick={() => setMainTab("tourney")} style={{ ...(mainTab === "tourney" ? s.activeTab : s.offTab), cursor: "pointer" }}>3. Tournaments (60 Lofts)</span>
          {isAdmin && <span onClick={() => setMainTab("admin")} style={{ ...(mainTab === "admin" ? s.activeTab : s.offTab), cursor: "pointer", color: "#dc2626" }}>4. Admin Panel</span>}
        </div>
      </div>

      <main style={s.container}>
        {mainTab === "flying" && <FlyingDashboard userId={user.uid} />}
        {mainTab === "tourney" && <TournamentDashboard user={{ ...user, email: user.phoneNumber || user.email }} />}
        {mainTab === "admin" && isAdmin && <AdminDashboard />}
        {mainTab === "breeding" && (
          <>
            <div style={s.statsGrid}>
              <div onClick={() => setViewMode("roster")} style={cardStyle("roster")}><div style={s.statLabel}>Males & Females</div><div style={{ ...s.statVal, fontSize: 18, marginTop: 8 }}>View Roster</div></div>
              <div onClick={() => setViewMode("all")} style={cardStyle("all")}><div style={s.statLabel}>Active Pairs</div><div style={s.statVal}>{activePairs.length}</div></div>
              <div onClick={() => setViewMode("babies")} style={cardStyle("babies")}><div style={s.statLabel}>Baby Pigeons (0-104d)</div><div style={{ ...s.statVal, color: "#0284c7" }}>{moultingBabies.length}</div></div>
              <div onClick={() => setViewMode("adults")} style={cardStyle("adults")}><div style={s.statLabel}>Adult Stage (&gt;104d)</div><div style={{ ...s.statVal, color: "#059669" }}>{adultPigeons.length}</div></div>
            </div>

            <section style={{ ...s.card, marginBottom: 18, borderColor: "#059669" }}>
              <label style={s.label}>Search Any Pigeon (Roster Birds, Parents & Offspring)</label>
              <input type="text" placeholder="Enter pigeon name or ring no..." value={search} onChange={(e) => setSearch(e.target.value)} style={s.input} />
              {pedigreeMatches.map((m, idx) => (
                <div key={m.uniqueKey || idx} style={{ ...s.pedigreeBox, marginTop: 10, borderColor: m.isBreeding ? "#ef4444" : "#059669" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                    <strong style={{ color: "#064e3b" }}>{m.name} ({m.gender || "Pigeon"})</strong>
                    <span style={{ ...s.ageBadge, background: m.isBreeding ? "#dc2626" : "#059669" }}>{m.statusBadge || m.age}</span>
                  </div>
                  <div style={{ fontSize: 13, marginTop: 6 }}><strong>Father:</strong> {m.father} | <strong>Mother:</strong> {m.mother} | <strong>Date:</strong> {m.comeDate || "N/A"}</div>
                  {m.children && m.children.length > 0 && <div style={{ fontSize: 13, marginTop: 4, color: "#0369a1" }}><strong>Offspring:</strong> {m.children.join(", ")}</div>}
                  {m.fullSiblings?.length > 0 && <div style={{ fontSize: 13, marginTop: 4, color: "#065f46" }}><strong>Full Siblings:</strong> {m.fullSiblings.join(", ")}</div>}
                  {m.halfSiblings?.length > 0 && <div style={{ fontSize: 13, marginTop: 4, color: "#b45309" }}><strong>Half Siblings:</strong> {m.halfSiblings.join(" | ")}</div>}
                </div>
              ))}
            </section>

            <section style={s.card}>
              <h3 style={{ margin: "0 0 12px" }}>+ New Breeding Pair</h3>
              <form onSubmit={handleSavePair} style={s.col}>
                <div style={s.row}>
                  <input type="text" placeholder="Male (Father) Name / Ring" value={maleName} onChange={(e) => setMaleName(e.target.value)} style={s.input} />
                  <input type="text" placeholder="Female (Mother) Name / Ring" value={femaleName} onChange={(e) => setFemaleName(e.target.value)} style={s.input} />
                </div>
                {relationAlert && (
                  <div style={{ padding: "8px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, background: relationAlert.startsWith("SAFE") ? "#ecfdf5" : "#fef3c7", color: relationAlert.startsWith("SAFE") ? "#065f46" : "#b45309" }}>
                    {relationAlert}
                  </div>
                )}
                <input type="datetime-local" value={pairingDate} onChange={(e) => setPairingDate(e.target.value)} style={s.input} />
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input type="text" placeholder="Baby Name / Ring (Optional)" value={babyInput} onChange={(e) => setBabyInput(e.target.value)} style={{ ...s.input, flex: 2 }} />
                  <input type="date" value={babyDate} onChange={(e) => setBabyDate(e.target.value)} style={{ ...s.input, flex: 1 }} />
                  <button type="button" onClick={handleAddBaby} style={s.darkBtn}>+ Add Baby</button>
                </div>
                {babyList.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {babyList.map((b, i) => (
                      <span key={i} style={s.chip}>
                        {b.name} ({b.comeDate || "No date"})
                        <button type="button" onClick={() => setBabyList(babyList.filter((_, idx) => idx !== i))} style={s.chipX}>x</button>
                      </span>
                    ))}
                  </div>
                )}
                <button type="submit" style={s.greenBtn}>Save Breeding Pair</button>
              </form>
            </section>

            {viewMode === "roster" ? (
              <BirdsRoster userId={user.uid} loftBirds={loftBirds} savedPairs={savedPairs} />
            ) : (
              <RecordsList viewMode={viewMode} savedPairs={activePairs} moultingBabies={moultingBabies} adultPigeons={adultPigeons} onDelete={handleDelete} onAssignAdultGender={handleAssignAdultGender} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
