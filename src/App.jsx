import React, { useState, useEffect, Suspense, lazy } from "react";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { collection, updateDoc, doc, getDoc, getDocs, setDoc, query, where, onSnapshot, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase.js";
import { s } from "./styles.js";
import SideDrawer from "./SideDrawer.jsx";
import ErrorCatcher from "./ErrorCatcher.jsx";

const BreedingDashboard = lazy(() => import("./BreedingDashboard.jsx"));
const FlyingDashboard = lazy(() => import("./FlyingDashboard.jsx"));
const TournamentDashboard = lazy(() => import("./TournamentDashboard.jsx"));
const AuthScreen = lazy(() => import("./AuthScreen.jsx"));
const AdminDashboard = lazy(() => import("./AdminDashboard.jsx"));
const SubscriptionGate = lazy(() => import("./SubscriptionGate.jsx"));
const PublicScoreboard = lazy(() => import("./PublicScoreboard.jsx"));

export default function App() {
  const [user, setUser] = useState(() => { try { return JSON.parse(window.localStorage.getItem("hflp_cached_user")); } catch { return null; } });
  const [authLoading, setAuthLoading] = useState(() => !window.localStorage.getItem("hflp_cached_user"));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(() => { try { return JSON.parse(window.localStorage.getItem("hflp_cached_profile")); } catch { return null; } });
  const [dynamicVips, setDynamicVips] = useState([]);
  const [mainTab, setMainTab] = useState("breeding");
  const APP_VERSION = "2.3";
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    fetch("/version.json?t=" + Date.now()).then((r) => r.json()).then((d) => { if (d.version && d.version !== APP_VERSION) setUpdateAvailable(true); }).catch(() => {});
  }, []);

  const handleAppUpdate = async () => {
    if ("caches" in window) await Promise.all((await caches.keys()).map((n) => caches.delete(n)));
    window.location.reload(true);
  };

  useEffect(() => {
    let unsubProfile = null;
    let unsubVips = null;

    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthLoading(false);
      if (unsubProfile) { unsubProfile(); unsubProfile = null; }
      if (unsubVips) { unsubVips(); unsubVips = null; }

      if (!u) {
        window.localStorage.removeItem("hflp_cached_user");
        window.localStorage.removeItem("hflp_cached_profile");
        return setUserProfile(null);
      }

      // Ensure Firestore has the fresh auth token before querying
      await u.getIdToken();

      window.localStorage.setItem("hflp_cached_user", JSON.stringify({ uid: u.uid, email: u.email, displayName: u.displayName || "", phoneNumber: u.phoneNumber || "" }));

      let deviceId = window.localStorage.getItem("hflp_device_id") || ("DEV_" + Math.random().toString(36).slice(2) + Date.now());
      window.localStorage.setItem("hflp_device_id", deviceId);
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
          const savedLoftName = window.localStorage.getItem("hflp_name") || "";
          const fiveDaysMs = Date.now() + 5 * 24 * 60 * 60 * 1000;

          await setDoc(userRef, {
            email: cleanMail,
            ownerName: oldData?.ownerName || savedLoftName || u.displayName || "",
            loftName: oldData?.loftName || savedLoftName || "",
            clubCity: oldData?.clubCity || "",
            legacyUid: oldDoc ? oldDoc.id : "",
            role: "user",
            status: "active",
            paymentStatus: oldData?.paymentStatus || "trial",
            subscriptionExpiryMs: oldData?.subscriptionExpiryMs || fiveDaysMs,
            activeSessionId: deviceId,
            createdAt: serverTimestamp()
          });
        } else if (isFreshLogin || !snap.data().activeSessionId) {
          await updateDoc(userRef, { activeSessionId: deviceId });
        }
      } catch (err) { console.error(err); }

      unsubProfile = onSnapshot(
        userRef,
        (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.activeSessionId && data.activeSessionId !== deviceId && !isFreshLogin) {
              alert("Logged out because this Gmail signed in on another device.");
              signOut(auth);
              return;
            }
            setUserProfile(data);
            window.localStorage.setItem("hflp_cached_profile", JSON.stringify(data));
          } else {
            setUserProfile({ email: u.email, role: "user", status: "active", paymentStatus: "unpaid" });
          }
        },
        () => {}
      );

      unsubVips = onSnapshot(
        doc(db, "settings", "vip_access"),
        (snap) => { if (snap.exists()) setDynamicVips(snap.data().emails || []); },
        () => {}
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubVips) unsubVips();
    };
  }, []);

  const fallback = <div style={{ padding: 40, textAlign: "center", fontWeight: "bold", color: "#064e3b" }}>🕊️ Loading High-Flyer Loft...</div>;
  const params = new URLSearchParams(window.location.search);
  if (params.get("live") || params.get("scores")) return <ErrorCatcher><Suspense fallback={fallback}><PublicScoreboard initialId={params.get("live")} db={db} /></Suspense></ErrorCatcher>;
  if (authLoading) return fallback;
  if (!user) return <Suspense fallback={fallback}><AuthScreen auth={auth} /></Suspense>;
  if (!userProfile) return fallback;
  if (userProfile?.status === "banned") return <div style={s.authBg}><div style={s.authCard}><h3 style={{ color: "#dc2626" }}>Account Suspended</h3><button type="button" onClick={() => signOut(auth)} style={s.darkBtn}>Logout</button></div></div>;

  const myEmail = (user.email || "").toLowerCase().trim();
  const isAdmin = userProfile?.role === "admin" || myEmail === "zoho5780@gmail.com";
  const isVip = dynamicVips.map((e) => String(e).toLowerCase().trim()).includes(myEmail);
  const status = userProfile?.paymentStatus || "unpaid";
  const expiryMs = Number(userProfile?.subscriptionExpiryMs || 0);

  const isPendingOrRejected = status === "pending" || status === "rejected" || status === "unpaid";
  const isValidTrial = status === "trial" && expiryMs > Date.now();
  const isValidPaid = (status === "paid" || status === "free_admin_gift") && (!expiryMs || expiryMs > Date.now());

  const hasActivePlan = isAdmin || isVip || (!isPendingOrRejected && (isValidTrial || isValidPaid));
  if (!hasActivePlan) return <Suspense fallback={fallback}><SubscriptionGate user={user} userProfile={userProfile} onLogout={() => signOut(auth)} /></Suspense>;

  const isTrialUser = !isAdmin && userProfile?.paymentStatus === "trial" && expiryMs > Date.now();
  const trialDaysLeft = isTrialUser ? Math.max(1, Math.ceil((expiryMs - Date.now()) / (1000 * 60 * 60 * 24))) : 0;

  const navBtn = (tab) => ({ flex: 1, padding: "10px 8px", borderRadius: 8, border: mainTab === tab ? "2px solid #059669" : "1px solid #cbd5e1", background: mainTab === tab ? "#059669" : "#fff", color: mainTab === tab ? "#fff" : "#0f172a", fontWeight: 700, fontSize: 12, cursor: "pointer" });

  return (
    <div style={s.pageBg}>
      {updateAvailable && <div style={{ background: "#f59e0b", color: "#fff", padding: 10, textAlign: "center", fontWeight: 700 }}>New Update Available! <button type="button" onClick={handleAppUpdate} style={{ marginLeft: 8, padding: "4px 10px", borderRadius: 6, border: "none", fontWeight: 700 }}>Update</button></div>}
      <header style={{ background: "#064e3b", color: "#fff", padding: "12px 16px" }}>
        <div style={{ maxWidth: 960, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button type="button" onClick={() => setDrawerOpen(true)} style={{ ...s.logoutBtn, width: "auto", margin: 0, background: "rgba(255,255,255,0.16)", color: "#fff", borderColor: "rgba(255,255,255,0.3)", padding: "6px 12px", fontSize: 14 }}>☰ Menu</button>
          {isTrialUser && (
            <span style={{ background: "#fef3c7", color: "#92400e", padding: "4px 10px", borderRadius: 999, fontSize: 12, fontWeight: 800 }}>
              ⏳ Free Trial: {trialDaysLeft} {trialDaysLeft === 1 ? "day" : "days"} left
            </span>
          )}
        </div>
      </header>
      <main style={{ maxWidth: 960, margin: "0 auto", padding: "14px 12px" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          <button type="button" onClick={() => setMainTab("breeding")} style={navBtn("breeding")}>Breeding Loft</button>
          <button type="button" onClick={() => setMainTab("flying")} style={navBtn("flying")}>Pigeon Flying</button>
          <button type="button" onClick={() => setMainTab("tournament")} style={navBtn("tournament")}>Live Tournament</button>
          {isAdmin && <button type="button" onClick={() => setMainTab("admin")} style={navBtn("admin")}>Admin Panel</button>}
        </div>
        <Suspense fallback={fallback}>
          {mainTab === "breeding" && <ErrorCatcher><BreedingDashboard user={user} userProfile={userProfile} /></ErrorCatcher>}
          {mainTab === "flying" && <ErrorCatcher><FlyingDashboard userId={user.uid} legacyUid={userProfile?.legacyUid || ""} /></ErrorCatcher>}
          {mainTab === "tournament" && <ErrorCatcher><TournamentDashboard user={user} userProfile={userProfile} /></ErrorCatcher>}
          {mainTab === "admin" && isAdmin && <AdminDashboard user={user} userProfile={{ ...userProfile, role: "admin" }} appVersion={APP_VERSION} onCheckUpdate={handleAppUpdate} />}
        </Suspense>
      </main>
      <SideDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} user={user} userProfile={{ ...userProfile, role: isAdmin ? "admin" : userProfile?.role }} mainTab={mainTab} setMainTab={setMainTab} onLogout={() => signOut(auth)} />
    </div>
  );
}
