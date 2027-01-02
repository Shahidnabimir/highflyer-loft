import { formatTime12h, getLoftDate, getLoftTimes, calcBirdMinutes, calcBestBirdsTotal, formatHrsMins } from './tournamentUtils.js';
import { FINAL_SCORECARD_CSS, PIGEON_BADGE_SVG } from './finalScorecardStyles.js';

export function printLoftScorecard(tournament, loft, totalBirds, countedBirds) {
  const { releaseTime, borderLine } = getLoftTimes(tournament, loft);
  const { totalMinutes, countedSet } = calcBestBirdsTotal(loft.birds || [], releaseTime, borderLine, tournament.endTime, countedBirds);
  const munsifDisplay = loft.munsif ? `${loft.munsif}${loft.munsif2 ? ` & ${loft.munsif2}` : ''}` : 'Not Assigned';
  const dsIdx = loft.doubleStampIdx !== null && loft.doubleStampIdx !== undefined && loft.doubleStampIdx !== '' ? Number(loft.doubleStampIdx) : null;

  const rowsHtml = Array.from({ length: totalBirds }, (_, idx) => {
    const p = loft.pigeonList?.[idx] || {};
    const t = loft.birds?.[idx];
    const fTime = loft.firstRoofTimes?.[idx];
    const st = loft.birdStatuses?.[idx];
    const m = calcBirdMinutes(releaseTime, borderLine, tournament.endTime, t);
    const isDropped = m > 0 && !countedSet.has(idx);
    const isDS = dsIdx === idx;
    const roofStr = fTime ? ` (${formatTime12h(fTime)})` : '';

    let statusHtml = '-';
    if (st === 'FALCON') statusHtml = `<span style="color:#dc2626;font-weight:700;">🦅 FALCON${roofStr}</span>`;
    else if (st === 'WRONG_LANDING') statusHtml = `<span style="color:#dc2626;font-weight:700;">🚫 WRONG${roofStr}</span>`;
    else if (st === 'FLEW_AGAIN') statusHtml = `<span style="color:#b45309;font-weight:700;">🔄 FLEW${roofStr}</span>`;
    else if (t === 'VOID') statusHtml = `<span style="color:#dc2626;font-weight:700;">VOID${roofStr}</span>`;
    else if (t) statusHtml = `✅ <strong>${formatTime12h(t)}</strong>`;
    else if (fTime) statusHtml = `⏳ ${formatTime12h(fTime)}`;

    const dsBadge = isDS ? ` <span style="background:#d97706;color:#fff;padding:1px 5px;border-radius:4px;font-size:9px;font-weight:800;">🏅 DS</span>` : '';
    const flightText = isDropped ? `${formatHrsMins(m)} (SKIP)` : m > 0 ? formatHrsMins(m) : '-';

    return `<tr style="background:${isDS ? '#fde68a' : isDropped ? '#f1f5f9' : '#fff'};">
      <td style="text-align:center;font-weight:800;">${idx + 1}</td>
      <td><strong>${p.breed || '-'}</strong>${dsBadge}</td>
      <td style="text-align:center;">${p.ring || '-'}</td>
      <td style="text-align:center;">${statusHtml}</td>
      <td style="text-align:right;font-weight:800;color:${isDropped ? '#475569' : m > 0 ? '#065f46' : '#64748b'};">${flightText}</td>
    </tr>`;
  }).join('');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>${loft.loftName} - Official Loft Scorecard</title><style>${FINAL_SCORECARD_CSS}</style></head><body>
    <div class="outer"><div class="inner">
      <div class="header">
        <div style="flex:1;text-align:center;">
          <h1 class="title"><strong>${tournament.name}</strong></h1>
          <div class="under-rules">Under Rules: <strong>${tournament.underRules || '-'}</strong></div>
          <div class="org">Official Personal Loft Scorecard • <strong>Form #${loft.serialNo || '01'}</strong></div>
        </div>
        <div>${PIGEON_BADGE_SVG}</div>
        <div class="meta-box">
          <div>Flight Date: <strong>${getLoftDate(tournament, loft) || '-'}</strong></div>
          <div>Udaan: <strong>${formatTime12h(releaseTime)}</strong></div>
          <div>Cut-Off: <strong>${formatTime12h(tournament.endTime)}</strong></div>
        </div>
      </div>

      <div class="prizes" style="grid-template-columns: repeat(4, 1fr);">
        <div class="prize-card"><div class="prize-lbl">Loft Owner</div><div class="prize-val">${loft.loftName} (${loft.district || '-'})</div></div>
        <div class="prize-card"><div class="prize-lbl">Ustad / Club</div><div class="prize-val">${loft.ustad || '-'}</div></div>
        <div class="prize-card"><div class="prize-lbl">Assigned Munsif</div><div class="prize-val">${munsifDisplay}</div></div>
        <div class="prize-card" style="border-color:#059669;background:#ecfdf5;"><div class="prize-lbl" style="color:#065f46;">Best ${countedBirds} Total</div><div class="prize-val" style="color:#065f46;">${formatHrsMins(totalMinutes)}</div></div>
      </div>

      <div class="sec-bar"><span>Individual Pigeon Flight Log (${totalBirds} Released • Best ${countedBirds} Counted)</span><span>Rank: #${loft.rank || '-'}</span></div>
      <table>
        <thead>
          <tr>
            <th class="bird-th" style="width:45px;">#</th>
            <th class="bird-th" style="text-align:left;">Breed / Color</th>
            <th class="bird-th">Ring / Mohar</th>
            <th class="bird-th">Baithak / Status</th>
            <th class="bird-th" style="text-align:right;width:110px;">Flight Time</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div class="signs">
        <div class="sign-line">Loft Owner Signature</div>
        <div class="sign-line">Assigned Munsif Signature</div>
        <div class="sign-line">Tournament Organiser Stamp</div>
      </div>
    </div></div><script>window.onload = () => { window.print(); };</script></body></html>`;

  const w = window.open('', '_blank', 'width=900,height=750');
  if (!w) return alert('Please allow pop-ups in your browser to print the Loft Scorecard PDF.');
  w.document.open();
  w.document.write(html);
  w.document.close();
}
