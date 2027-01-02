import { formatTime12h, getReleaseStatus, getLoftTimes, getBahadurPigeon, getDoubleStampWinner, calcBirdMinutes, calcBestBirdsTotal, formatHrsMins } from './tournamentUtils.js';
import { FINAL_SCORECARD_CSS, PIGEON_BADGE_SVG } from './finalScorecardStyles.js';

export function printFinalScorecard(tournament) {
  const totalBirds = Number(tournament.totalBirds || tournament.birdsCount) || 7;
  const countedBirds = Math.min(Number(tournament.countedBirds) || totalBirds, totalBirds);
  const udaan12 = formatTime12h(tournament.releaseTime), border12 = formatTime12h(tournament.borderLine), cutoff12 = formatTime12h(tournament.endTime);
  const windowStr = tournament.matchEndDate && tournament.matchEndDate !== tournament.matchDate ? `${tournament.matchDate} to ${tournament.matchEndDate}` : tournament.matchDate;

  const bahadur = getBahadurPigeon(tournament);
  const dsStats = getDoubleStampWinner(tournament);
  const fallbackPrize = tournament.bahadurPigeon || tournament.bahadurPigeonPrize;
  const firstPrize = tournament.firstBahadurPrize || fallbackPrize || '-';
  const lastPrize = tournament.lastBahadurPrize || fallbackPrize || '-';

  const org1 = `Org 1: <strong>${tournament.organiser || '-'}</strong>${tournament.phone ? ` (📞 ${tournament.phone})` : ''}`;
  const org2 = (tournament.organiser2 || tournament.phone2) ? ` | Org 2: <strong>${tournament.organiser2 || '-'}</strong>${tournament.phone2 ? ` (📞 ${tournament.phone2})` : ''}` : '';

  const sorted = (tournament.lofts || []).map((l) => {
    const { releaseTime, borderLine } = getLoftTimes(tournament, l);
    const { totalMinutes, countedSet } = calcBestBirdsTotal(l.birds || [], releaseTime, borderLine, tournament.endTime, countedBirds);
    return { ...l, finalTotal: totalMinutes, countedSet, releaseTime, borderLine };
  }).sort((a, b) => {
    const aOut = getReleaseStatus(tournament, a).isCancelled ? 1 : 0, bOut = getReleaseStatus(tournament, b).isCancelled ? 1 : 0;
    return aOut !== bOut ? aOut - bOut : b.finalTotal - a.finalTotal;
  });

  const birdHeaders = Array.from({ length: totalBirds }, (_, i) => `<th class="bird-th">Bird ${i + 1}</th>`).join('');
  const rowsHtml = sorted.map((loft, rank) => {
    const out = getReleaseStatus(tournament, loft).isCancelled;
    const dsIdx = loft.doubleStampIdx !== null && loft.doubleStampIdx !== undefined && loft.doubleStampIdx !== '' ? Number(loft.doubleStampIdx) : null;
    const cells = Array.from({ length: totalBirds }, (_, i) => {
      const t = loft.birds?.[i];
      const fTime = loft.firstRoofTimes?.[i];
      const st = loft.birdStatuses?.[i];
      const roofStr = fTime ? `<br/><span style="font-size:8.5px;color:#475569;font-weight:700;">${formatTime12h(fTime)}</span>` : '';
      const isDS = dsIdx === i;
      const dsTag = isDS ? `<div style="font-size:8px;font-weight:900;color:#b45309;">🏅 DS</div>` : '';
      const cellBg = isDS ? '#fde68a' : 'transparent';

      if (out) return `<td style="text-align:center;color:#dc2626;background:${cellBg};">${dsTag}OUT</td>`;
      if (st === 'FALCON') return `<td style="text-align:center;color:#dc2626;font-weight:700;background:${cellBg};">${dsTag}🦅 FALCON${roofStr}</td>`;
      if (st === 'WRONG_LANDING') return `<td style="text-align:center;color:#dc2626;font-weight:700;background:${cellBg};">${dsTag}🚫 WRONG${roofStr}</td>`;
      if (st === 'FLEW_AGAIN') return `<td style="text-align:center;color:#b45309;font-weight:700;background:${cellBg};">${dsTag}🔄 FLEW${roofStr}</td>`;
      if (t === 'VOID') return `<td style="text-align:center;color:#dc2626;font-weight:700;background:${cellBg};">${dsTag}VOID${roofStr}</td>`;
      if (!t) return `<td style="text-align:center;color:#94a3b8;background:${cellBg};">${dsTag}${fTime ? `⏳ ${formatTime12h(fTime)}` : '-'}</td>`;

      const mins = calcBirdMinutes(loft.releaseTime, loft.borderLine, tournament.endTime, t);
      const isDropped = mins > 0 && !loft.countedSet.has(i);
      const durText = mins > 0 ? `${formatHrsMins(mins)}${isDropped ? ' (SKIP)' : ''}` : 'CUT';
      return `<td style="text-align:center;background:${isDS ? '#fde68a' : isDropped ? '#f1f5f9' : 'transparent'};">${dsTag}<strong>${formatTime12h(t)}</strong><br/><span style="font-size:9px;color:${isDropped ? '#475569' : mins > 0 ? '#065f46' : '#dc2626'};">${durText}</span></td>`;
    }).join('');
    const dsLoftTag = dsIdx !== null && !out ? ` • <strong style="color:#b45309;">🏅 DS: B${dsIdx + 1}</strong>` : '';
    return `<tr style="background:${out ? '#fef2f2' : rank === 0 && loft.finalTotal > 0 ? '#fefce8' : '#fff'};"><td style="text-align:center;font-weight:800;">${out ? 'OUT' : `#${rank + 1}`}</td><td><strong>${loft.loftName}</strong><br/><span style="font-size:9.5px;color:#475569;">(${loft.district || '-'}) • Form #${loft.serialNo || '01'}${dsLoftTag}</span></td>${cells}<td style="text-align:center;font-weight:900;color:${out ? '#dc2626' : '#065f46'};">${out ? 'OUT' : formatHrsMins(loft.finalTotal)}</td></tr>`;
  }).join('');


    const dsPrizeCardHtml = dsStats && dsStats.prizePool > 0
    ? `<div class="prize-card" style="border-color:#d97706;background:#fffbeb;"><div class="prize-lbl" style="color:#b45309;">🏅 Double Stamp Pool</div><div class="prize-val" style="color:#92400e;">₹${dsStats.prizePool}</div></div>`
    : '';

  const dsBannerHtml = dsStats && dsStats.winner
    ? ` &nbsp;|&nbsp; 🏅 <strong>Double Stamp Winner${dsStats.prizePool > 0 ? ` (₹${dsStats.prizePool})` : ''}:</strong> ${dsStats.winner.birdName}${dsStats.winner.ring ? ` (${dsStats.winner.ring})` : ''} (${dsStats.winner.loftName} • ${formatHrsMins(dsStats.winner.mins)})`
    : '';

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Official Result - ${tournament.name}</title><style>${FINAL_SCORECARD_CSS}</style></head><body>
    <div class="outer"><div class="inner">
      <div class="header">
        <div style="flex:1;text-align:center;">
          <h1 class="title"><strong>${tournament.name}</strong></h1>
          <div class="under-rules">Under Rules: <strong>${tournament.underRules || '-'}</strong></div>
          <div class="org">${org1}${org2}</div>
        </div>
        <div>${PIGEON_BADGE_SVG}</div>
        <div class="meta-box">
          <div>Window: <strong>${windowStr}</strong></div>
          <div>Birds: <strong>${totalBirds} Total (Best ${countedBirds})</strong></div>
          <div>Udaan: <strong>${udaan12}</strong> | Cut-Off: <strong>${cutoff12}</strong></div>
        </div>
      </div>
      <div class="prizes">
        <div class="prize-card"><div class="prize-lbl">1st Prize (Champion)</div><div class="prize-val">${tournament.prize1 || '-'}</div></div>
        <div class="prize-card"><div class="prize-lbl">2nd Prize (Runner-Up)</div><div class="prize-val">${tournament.prize2 || '-'}</div></div>
        <div class="prize-card"><div class="prize-lbl">3rd Prize</div><div class="prize-val">${tournament.prize3 || '-'}</div></div>
        <div class="prize-card" style="border-color:#dc2626;background:#fff5f5;"><div class="prize-lbl" style="color:#b91c1c;">1st Bahadur Prize</div><div class="prize-val" style="color:#991b1b;">${firstPrize}</div></div>
        <div class="prize-card" style="border-color:#dc2626;background:#fff5f5;"><div class="prize-lbl" style="color:#b91c1c;">Last Bahadur Prize</div><div class="prize-val" style="color:#991b1b;">${lastPrize}</div></div>
        ${dsPrizeCardHtml}
      </div>
      ${(bahadur || (dsStats && dsStats.winner)) ? `<div class="bahadur-banner">🥇 <strong>1st Bahadur:</strong> ${bahadur?.firstBahadur?.birdName || '-'} (${bahadur?.firstBahadur?.loftName || '-'} • ${formatHrsMins(bahadur?.firstBahadur?.mins)}) &nbsp;|&nbsp; 🦅 <strong>Last Bahadur:</strong> ${bahadur?.lastBahadur?.birdName || '-'} (${bahadur?.lastBahadur?.loftName || '-'} • ${formatHrsMins(bahadur?.lastBahadur?.mins)})${dsBannerHtml}</div>` : ''}
      <div class="sec-bar"><span>Official Final Standings (Best ${countedBirds} of ${totalBirds} Birds Counted)</span><span>Border: ${border12} • Total Lofts: ${sorted.length}</span></div>
      <table><thead><tr><th class="bird-th" style="width:44px;">Rank</th><th class="bird-th" style="text-align:left;min-width:130px;">Loft Owner (District)</th>${birdHeaders}<th class="bird-th" style="width:86px;background:#065f46;color:#fff;">Best ${countedBirds}</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <div class="signs"><div class="sign-line">Chief Referee / Munsif Coordinator</div><div class="sign-line">Tournament Organiser Signature</div><div class="sign-line">Association Official Stamp</div></div>
    </div></div><script>window.onload = () => { window.print(); };</script></body></html>`;

  const w = window.open('', '_blank', 'width=1100,height=800');
  if (!w) return alert('Please allow pop-ups in your browser to download the Final Scorecard PDF.');
  w.document.open(); w.document.write(html); w.document.close();
}
