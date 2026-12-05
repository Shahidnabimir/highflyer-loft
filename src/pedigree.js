export function getBabies(pair) {
  return (pair.babyNames || []).map((b) =>
    typeof b === "string" ? { name: b, comeDate: "" } : b
  );
}

export function getAgeDays(comeDate) {
  if (!comeDate) return null;
  const days = Math.floor((new Date() - new Date(comeDate)) / (1000 * 60 * 60 * 24));
  return days < 0 ? 0 : days;
}

export function getDaysOld(comeDate) {
  const days = getAgeDays(comeDate);
  if (days === null) return "Date not set";
  return `${days} day${days === 1 ? "" : "s"} old (${days > 104 ? "Adult Stage" : "Moulting"})`;
}

export function findPigeonDetails(queryText, pairs, loftBirds = []) {
  const q = queryText.trim().toLowerCase();
  if (!q) return [];
  const matches = [];
  const seenKeys = new Set();

  // 1. Search all offspring (babies) from breeding pairs
  pairs.forEach((p) => {
    const babies = getBabies(p);
    babies.forEach((b) => {
      if (b.name.toLowerCase().includes(q)) {
        const key = `${b.name.toLowerCase()}_${p.maleName.toLowerCase()}_${p.femaleName.toLowerCase()}`;
        seenKeys.add(b.name.toLowerCase());

        const fullSiblings = babies
          .filter((sib) => sib.name.toLowerCase() !== b.name.toLowerCase())
          .map((sib) => sib.name);

        const halfSiblings = [];
        pairs.forEach((otherP) => {
          if (otherP.id === p.id) return;
          const sameFather = otherP.maleName.toLowerCase() === p.maleName.toLowerCase();
          const sameMother = otherP.femaleName.toLowerCase() === p.femaleName.toLowerCase();
          if (sameFather || sameMother) {
            getBabies(otherP).forEach((hs) => {
              halfSiblings.push(`${hs.name} (${sameFather ? "Same Father" : "Same Mother"})`);
            });
          }
        });

        // Check if this offspring is also in the adult roster or breeding
        const activePair = pairs.find(
          (ap) => !ap.endedDate && (ap.maleName.toLowerCase() === b.name.toLowerCase() || ap.femaleName.toLowerCase() === b.name.toLowerCase())
        );
        const rosterEntry = loftBirds.find((lb) => lb.name.toLowerCase() === b.name.toLowerCase());

        matches.push({
          uniqueKey: key,
          name: b.name,
          gender: rosterEntry?.gender || (activePair ? (activePair.maleName.toLowerCase() === b.name.toLowerCase() ? "Male" : "Female") : "Offspring"),
          statusBadge: activePair ? `IN BREEDING (with ${activePair.maleName.toLowerCase() === b.name.toLowerCase() ? activePair.femaleName : activePair.maleName})` : getDaysOld(b.comeDate),
          isBreeding: Boolean(activePair),
          father: p.maleName,
          mother: p.femaleName,
          comeDate: b.comeDate,
          fullSiblings,
          halfSiblings
        });
      }
    });
  });

  // 2. Search all Males & Females in the Roster and Breeding Pairs
  const parentRosterMap = {};
  loftBirds.forEach((b) => {
    parentRosterMap[b.name.toLowerCase()] = { name: b.name, gender: b.gender, addedDate: b.addedDate };
  });
  pairs.forEach((p) => {
    if (p.maleName && !parentRosterMap[p.maleName.toLowerCase()]) {
      parentRosterMap[p.maleName.toLowerCase()] = { name: p.maleName, gender: "Male", addedDate: p.pairingDate?.slice(0, 10) };
    }
    if (p.femaleName && !parentRosterMap[p.femaleName.toLowerCase()]) {
      parentRosterMap[p.femaleName.toLowerCase()] = { name: p.femaleName, gender: "Female", addedDate: p.pairingDate?.slice(0, 10) };
    }
  });

  Object.values(parentRosterMap).forEach((bird) => {
    const bLower = bird.name.toLowerCase();
    if (bLower.includes(q) && !seenKeys.has(bLower)) {
      const birdPairs = pairs.filter(
        (p) => p.maleName?.toLowerCase() === bLower || p.femaleName?.toLowerCase() === bLower
      );
      const activePair = birdPairs.find((p) => !p.endedDate);
      const children = birdPairs.flatMap((p) => getBabies(p).map((c) => c.name));

      matches.push({
        uniqueKey: `roster_${bLower}`,
        name: bird.name,
        gender: bird.gender,
        statusBadge: activePair
          ? `IN BREEDING (with ${activePair.maleName.toLowerCase() === bLower ? activePair.femaleName : activePair.maleName})`
          : "FREE / IN ROSTER",
        isBreeding: Boolean(activePair),
        father: "Foundation / Roster Bird",
        mother: "Foundation / Roster Bird",
        comeDate: bird.addedDate || "",
        fullSiblings: [],
        halfSiblings: [],
        children
      });
    }
  });

  return matches;
}

export function checkMatingRelation(maleName, femaleName, pairs) {
  const m = maleName.trim().toLowerCase();
  const f = femaleName.trim().toLowerCase();
  if (!m || !f) return null;

  let mParents = null;
  let fParents = null;

  pairs.forEach((p) => {
    const babies = getBabies(p).map((b) => b.name.toLowerCase());
    if (babies.includes(m)) mParents = { father: p.maleName.toLowerCase(), mother: p.femaleName.toLowerCase() };
    if (babies.includes(f)) fParents = { father: p.maleName.toLowerCase(), mother: p.femaleName.toLowerCase() };
  });

  if (mParents && (mParents.father === f || mParents.mother === f)) {
    return "INBREEDING ALERT: Direct Parent-Offspring pairing!";
  }
  if (fParents && (fParents.father === m || fParents.mother === m)) {
    return "INBREEDING ALERT: Direct Parent-Offspring pairing!";
  }
  if (mParents && fParents) {
    if (mParents.father === fParents.father && mParents.mother === fParents.mother) {
      return "INBREEDING ALERT: Full Brother & Sister pairing!";
    }
    if (mParents.father === fParents.father || mParents.mother === fParents.mother) {
      return "LINE-BREEDING NOTICE: Half-Brother & Half-Sister pairing.";
    }
  }
  return "SAFE PAIRING: No direct sibling or parent overlap detected.";
}
