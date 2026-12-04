export const getBabies = (pair) =>
  (pair.babyNames || []).map((b) =>
    typeof b === 'string' ? { name: b, comeDate: '' } : b
  );

export const getAgeDays = (dateStr) => {
  if (!dateStr) return null;
  const diff = Math.floor(
    (new Date() - new Date(dateStr)) / (1000 * 60 * 60 * 24)
  );
  return diff >= 0 ? diff : 0;
};

export const getDaysOld = (dateStr) => {
  const days = getAgeDays(dateStr);
  if (days === null) return 'Date not set';
  return days > 104 ? `${days}d (Adult)` : `${days}d (Moulting)`;
};

const norm = (str) => (str || '').trim().toLowerCase();

export function findPigeonDetails(searchTerm, savedPairs) {
  const term = norm(searchTerm);
  if (!term) return [];

  const allBabies = [];
  savedPairs.forEach((p) => {
    getBabies(p).forEach((b) => {
      allBabies.push({
        name: b.name,
        comeDate: b.comeDate,
        father: p.maleName,
        mother: p.femaleName,
        pairId: p.id,
      });
    });
  });

  return allBabies
    .filter((b) => norm(b.name).includes(term))
    .map((target) => {
      const fullSiblings = [];
      const halfSiblings = [];
      allBabies.forEach((other) => {
        if (
          norm(other.name) === norm(target.name) &&
          other.pairId === target.pairId
        )
          return;
        const sameDad = norm(other.father) === norm(target.father);
        const sameMom = norm(other.mother) === norm(target.mother);
        if (sameDad && sameMom) fullSiblings.push(other.name);
        else if (sameDad)
          halfSiblings.push(`${other.name} (Mother: ${other.mother})`);
        else if (sameMom)
          halfSiblings.push(`${other.name} (Father: ${other.father})`);
      });
      return {
        ...target,
        age: getDaysOld(target.comeDate),
        fullSiblings,
        halfSiblings,
      };
    });
}

export function checkMatingRelation(maleName, femaleName, savedPairs) {
  const m = norm(maleName);
  const f = norm(femaleName);
  if (!m || !f) return null;

  const detailsM = findPigeonDetails(m, savedPairs).find(
    (x) => norm(x.name) === m
  );
  const detailsF = findPigeonDetails(f, savedPairs).find(
    (x) => norm(x.name) === f
  );

  if (detailsF && norm(detailsF.father) === m)
    return 'WARNING: Father x Daughter Mating!';
  if (detailsM && norm(detailsM.mother) === f)
    return 'WARNING: Son x Mother Mating!';
  if (detailsM && detailsF) {
    const sameDad = norm(detailsM.father) === norm(detailsF.father);
    const sameMom = norm(detailsM.mother) === norm(detailsF.mother);
    if (sameDad && sameMom) return 'WARNING: Full Brother x Sister!';
    if (sameDad)
      return `CAUTION: Half-Siblings (Same Father: ${detailsM.father})`;
    if (sameMom)
      return `CAUTION: Half-Siblings (Same Mother: ${detailsM.mother})`;
  }
  return 'SAFE: No direct parent or sibling relation found';
}

export function groupBySire(savedPairs) {
  const map = {};
  savedPairs.forEach((p) => {
    const key = norm(p.maleName);
    if (!map[key]) map[key] = { sireName: p.maleName, pairings: [] };
    map[key].pairings.push(p);
  });
  return Object.values(map).map((g) => ({
    ...g,
    pairings: g.pairings.sort(
      (a, b) => new Date(a.pairingDate) - new Date(b.pairingDate)
    ),
  }));
}
