import { formatTime12h, getLoftDate, getLoftTimes, calcBestBirdsTotal, formatHrsMins } from './tournamentUtils.js';
import { PRINT_SHEET_CSS } from './printStyles.js';

export function printEntrySheet(loft, tournament) {
  const birdsArr = Array.isArray(loft.birds) ? loft.birds : [];
  const totalBirds = Number(tournament.totalBirds || tournament.birdsCount) || birdsArr.length || 7;
  const countedBirds = Math.min(Number(tournament.countedBirds) || totalBirds, totalBirds);
  const serial = String(loft.serialNo || '01').padStart(2, '0');
  const regDate = loft.regDate || new Date().toISOString().slice(0, 10);
  const flightDate = getLoftDate(tournament, loft) || tournament.matchDate || '-';
  const { releaseTime, borderLine } = getLoftTimes(tournament, loft);
  const udaan12 = formatTime12h(releaseTime), border12 = formatTime12h(borderLine), cutoff12 = formatTime12h(tournament.endTime);

  const { totalMinutes, countedSet } = calcBestBirdsTotal(birdsArr, releaseTime, borderLine, tournament.endTime, countedBirds);
  const rawAmt = String(tournament.feePerLoft || loft.feeAmount || loft.feeReceipt || '').trim();
  const cleanAmt = rawAmt && !rawAmt.startsWith('₹') && /^\d/.test(rawAmt) ? `₹${rawAmt}` : rawAmt;
  const isPaid = (loft.payStatus || 'PAID').toUpperCase() === 'PAID';
  const feeDisplay = isPaid ? `${cleanAmt ? `${cleanAmt} — ` : ''}✓ Paid` : `${cleanAmt ? `${cleanAmt} — ` : ''}Pending`;

  const org1 = `Organiser 1: <strong>${tournament.organiser || '-'}</strong>${tournament.phone ? ` (📞 ${tournament.phone})` : ''}`;
  const org2 = (tournament.organiser2 || tournament.phone2) ? ` &nbsp;|&nbsp; Organiser 2: <strong>${tournament.organiser2 || '-'}</strong>${tournament.phone2 ? ` (📞 ${tournament.phone2})` : ''}` : '';
  const munsifDisplay = loft.munsif ? `${loft.munsif}${loft.munsif2 ? ` & ${loft.munsif2}` : ''}` : 'Pending';
  const categoryLabel = countedBirds < totalBirds ? `${totalBirds}-Bird High-Flyer (Best ${countedBirds} Counted)` : `${totalBirds}-Bird High-Flyer Category`;

  const rowsHtml = Array.from({ length: totalBirds }, (_, i) => {
    const p = loft.pigeonList?.[i] || {};
    const landTime = birdsArr[i];
    const validLand = landTime && landTime !== 'VOID' ? formatTime12h(landTime) : (landTime === 'VOID' ? 'VOID' : '');
    const isSkipped = validLand && validLand !== 'VOID' && !countedSet.has(i) && countedBirds < totalBirds;
    const baithakCell = isSkipped ? `${validLand} <span style="font-size:9.5px;color:#b45309;">(SKIP)</span>` : validLand;
    return `<tr><td style="text-align:center;font-weight:700;">${i + 1}</td><td>${p.breed || ''}</td><td>${p.ring || ''}</td><td style="text-align:center;">${udaan12}</td><td style="text-align:center;font-weight:700;">${baithakCell}</td></tr>`;
  }).join('');

  const totalText = totalMinutes > 0 ? formatHrsMins(totalMinutes) : '____ Hrs ____ Mins';
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Entry Form #${serial}</title><style>${PRINT_SHEET_CSS}</style></head><body>
    <div class="outer"><div class="inner">
      <div class="header">
        <div style="flex:1;"><h1 class="title">${tournament.name || '-'}</h1><div class="under-rules">Under Rules: <strong>${tournament.underRules || '-'}</strong></div><div class="org">${org1}${org2}</div></div>
        <div class="meta-box"><div>Entry No: <strong>#${serial}</strong></div><div>Reg. Date: <strong>${regDate}</strong></div><div>Total Fee / Loft: <strong style="color:${isPaid ? '#065f46' : '#b45309'};">${feeDisplay}</strong></div></div>
      </div>
      <div class="prizes">
        <div class="prize-card"><div class="prize-lbl">1st Prize (Champion)</div><div class="prize-val">${tournament.prize1 || '-'}</div></div>
        <div class="prize-card"><div class="prize-lbl">2nd Prize (Runner-Up)</div><div class="prize-val">${tournament.prize2 || '-'}</div></div>
        <div class="prize-card"><div class="prize-lbl">3rd Prize</div><div class="prize-val">${tournament.prize3 || '-'}</div></div>
      </div>
      <div class="sec-bar"><span>1. Participant &amp; Loft GPS Registration Details</span><span>${categoryLabel} • Flight Date: ${flightDate}</span></div>
      <table>
        <tr><td class="info-lbl">Participant / Loft Name</td><td class="info-val">${loft.loftName || '-'}</td><td class="info-lbl">Ustad / Club Affiliation</td><td class="info-val">${loft.ustad || '-'}</td></tr>
        <tr><td class="info-lbl">District</td><td class="info-val">${loft.district || '-'}</td><td class="info-lbl">Contact Mobile</td><td class="info-val">${loft.phone || '-'}</td></tr>
        <tr><td class="info-lbl">Loft GPS Latitude</td><td class="info-val">${loft.lat ? `${loft.lat}° N` : '-'}</td><td class="info-lbl">Loft GPS Longitude</td><td class="info-val">${loft.lng ? `${loft.lng}° E` : '-'}</td></tr>
        <tr><td class="info-lbl">Entry Serial No.</td><td class="info-val">#${serial}</td><td class="info-lbl">Assigned Munsif</td><td class="info-val">${munsifDisplay}</td></tr>
      </table>
      <div class="sec-bar"><span>2. Bird Identification &amp; Flight Timing Log</span><span>Udaan: ${udaan12} • Cut-off: ${cutoff12}</span></div>
      <table><thead><tr><th class="bird-th" style="width:44px;">S.No</th><th class="bird-th" style="text-align:left;">Pigeon Name / Color / Mark</th><th class="bird-th" style="width:24%;">Ring No. / Wing Stamp</th><th class="bird-th" style="width:16%;">Udaan Time</th><th class="bird-th" style="width:18%;">Baithak Time</th></tr></thead>
      <tbody>${rowsHtml}<tr class="agg-row"><td colspan="4" style="text-align:right;">Aggregate Official Flight Duration (Best ${countedBirds} of ${totalBirds}):</td><td style="text-align:center;">${totalText}</td></tr></tbody></table>
      <div class="rules"><h4>3. Official Tournament Rules &amp; Referee Guidelines</h4><ol>
        <li>Out of ${totalBirds} stamped birds released at Udaan (${udaan12}), the top ${countedBirds} longest-flying birds before Cut-off (${cutoff12}) are counted toward the official aggregate duration.</li>
        <li>Loft GPS coordinates (${loft.lat || '-'}° N, ${loft.lng || '-'}° E) are verified by the Munsif within 100 ft prior to morning release.</li>
        <li>Baithak time is recorded on the bird's first roof touch and counted only after verified cage entry without outside assistance.</li>
        <li>Any bird landing before Border Time (${border12}) or tampering with wing stamps results in immediate disqualification.</li>
        <li>By signing this official document, the participant accepts all recorded timings and referee decisions as final.</li>
      </ol></div>
      <div class="signs"><div class="sign-line">Participant / Loft Owner Signature</div><div class="sign-line">Assigned Referee (Munsif) Signature</div><div class="sign-line">Tournament Committee / Organiser Stamp</div></div>
    </div></div><script>window.onload = () => { window.print(); };</script></body></html>`;

  const w = window.open('', '_blank', 'width=900,height=1100');
  if (w) { w.document.open(); w.document.write(html); w.document.close(); }
}
