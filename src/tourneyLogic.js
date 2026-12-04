export function toMins(timeStr) {
  if (!timeStr) return null;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function formatHrsMins(totalMins) {
  if (!totalMins || totalMins <= 0) return '0h 0m';
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h}h ${m}m`;
}

export function calcBirdTourneyScore(
  initialTime,
  borderlineTime,
  lineTime,
  landTime,
  overtimeAllowed
) {
  const start = toMins(initialTime);
  const border = toMins(borderlineTime);
  const line = toMins(lineTime);
  const land = toMins(landTime);

  if (start === null || land === null)
    return { status: 'FLYING', regMins: 0, overMins: 0, totalMins: 0 };
  if (border !== null && land < border)
    return {
      status: 'BELOW BORDERLINE (0m)',
      regMins: 0,
      overMins: 0,
      totalMins: 0,
    };

  const totalFlown = Math.max(0, land - start);
  const maxRegular = line !== null ? Math.max(0, line - start) : totalFlown;

  if (line === null || land <= line)
    return {
      status: 'QUALIFIED',
      regMins: totalFlown,
      overMins: 0,
      totalMins: totalFlown,
    };

  const extraOvertime = land - line;
  if (overtimeAllowed) {
    return {
      status: `OVERTIME (+${formatHrsMins(extraOvertime)})`,
      regMins: maxRegular,
      overMins: extraOvertime,
      totalMins: maxRegular + extraOvertime,
    };
  }
  return {
    status: 'LINE TIME CAP',
    regMins: maxRegular,
    overMins: 0,
    totalMins: maxRegular,
  };
}
