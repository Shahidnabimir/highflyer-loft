export const checkUserAccess = (userData) => {
  // 1. If profile is still loading, don't lock the screen yet
  if (!userData) {
    return { hasAccess: false, status: "loading", daysLeft: 0 };
  }

  const now = new Date();

  // 2. Keep all existing free/admin users unlocked
  if (userData.isFreeAccess === true || userData.isAdmin === true) {
    return { hasAccess: true, status: "free_override", daysLeft: null };
  }

  // 3. Keep existing paid users unlocked
  if (userData.subscriptionEndsAt && new Date(userData.subscriptionEndsAt) > now) {
    return { hasAccess: true, status: "paid", daysLeft: null };
  }

  // 4. Check 5-day free trial (only runs if trialEndsAt exists)
  if (userData.trialEndsAt) {
    const trialEnd = new Date(userData.trialEndsAt);
    if (trialEnd > now) {
      const msLeft = trialEnd - now;
      const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
      return { hasAccess: true, status: "trial", daysLeft };
    }
  }

  // 5. No active trial, not paid, and not free override -> Lock dashboard
  return { hasAccess: false, status: "expired", daysLeft: 0 };
};
