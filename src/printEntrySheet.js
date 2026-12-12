import { formatTime12h, getLoftDate, formatHrsMins } from './tournamentUtils.js';

export function printEntrySheet(loft, tournament) {
  const count = Number(tournament.birdsCount) || 7;
  const serial = String(loft.serialNo || '01').padStart(2, '0');
  const regDate = loft.regDate || new Date().toISOString().slice(0, 10);
  const flightDate = getLoftDate(tournament, loft) || tournament.matchDate || '-';
  const udaan12 = formatTime12h(tournament.releaseTime);
  const border12 = formatTime12h(tournament.borderLine);
  const cutoff12 = formatTime12h(tournament.endTime);

  const rawAmt = String(loft.feeAmount || loft.feeReceipt || '').trim();
  const cleanAmt = rawAmt && !rawAmt.startsWith('₹') && /^\d/.test(rawAmt) ? `₹${rawAmt}` : rawAmt;
  const isPaid = (loft.payStatus || 'PAID').toUpperCase() === 'PAID';
  const feeDisplay = isPaid
    ? `${cleanAmt ? `${cleanAmt} — ` : ''}✓ Paid`
    : `${cleanAmt ? `${cleanAmt} — ` : ''}Pending`;

  const pigeonSvg = `
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://w3.org">
      <circle cx="32" cy="32" r="30" fill="#ecfdf5" stroke="#065f46" stroke-width="2"/>
      <path d="M44 21C41 16 34 15 29 19C25 22 23 27 18 31L11 35L19 37L15 44L25 40C31 42 39 39 43 32C45 28 46 24 44 21Z" fill="#065f46"/>
      <path d="M44 21L50 22L45 25Z" fill="#d97706"/>
      <circle cx="41" cy="21" r="1.5" fill="#fff"/>
      <path d="M27 40L25 48M32 40L31 48" stroke="#b45309" stroke-width="2" stroke-linecap="round"/>
    </svg>`;

  const rowsHtml = Array.from({ length: count }, (_, i) => {
    const p = loft.pigeonList?.[i] || {};
    const landTime = loft.birds?.[i];
    const validLand = landTime && landTime !== 'VOID' ? formatTime12h(landTime) : (landTime === 'VOID' ? 'VOID' : '');
    return `
      <tr>
        <td style="text-align:center;font-weight:700;">${i + 1}</td>
        <td>${p.breed || ''}</td>
        <td>${p.ring || ''}</td>
        <td style="text-align:center;">${udaan12}</td>
        <td style="text-align:center;font-weight:700;">${validLand}</td>
      </tr>`;
  }).join('');

  const totalText = loft.totalMinutes > 0 ? formatHrsMins(loft.totalMinutes) : '____ Hrs ____ Mins';

  const html = `<!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8" />
    <title>Entry Form #${serial} - ${loft.loftName}</title>
    <style>
      @page { size: A4 portrait; margin: 10mm; }
      body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; background: #fff; }
      .outer { border: 3px solid #065f46; padding: 4px; }
      .inner { border: 1.5px solid #065f46; padding: 14px 16px; }
      .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #065f46; padding-bottom: 10px; gap: 10px; }
      .title { font-size: 26px; font-weight: 900; color: #065f46; margin: 0; letter-spacing: 0.5px; text-transform: uppercase; line-height: 1.1; }
      .sub { font-size: 12px; font-weight: 800; color: #047857; margin-top: 4px; letter-spacing: 0.4px; text-transform: uppercase; }
      .org { font-size: 11px; color: #1e293b; margin-top: 4px; font-weight: 600; }
      .meta-box { border: 1.5px solid #065f46; border-radius: 6px; padding: 7px 12px; font-size: 11.5px; line-height: 1.55; min-width: 175px; background: #f8fafc; }
      .prizes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; }
      .prize-card { border: 1px solid #94a3b8; border-radius: 6px; padding: 6px 8px; text-align: center; background: #f8fafc; }
      .prize-lbl { font-size: 10px; font-weight: 700; color: #475569; }
      .prize-val { font-size: 15px; font-weight: 900; color: #0f172a; margin-top: 2px; }
      .sec-bar { background: #065f46; color: #fff; padding: 5px 10px; font-size: 12px; font-weight: 800; display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
      table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
      th, td { border: 1px solid #64748b; padding: 6px 8px; }
      .info-lbl { background: #f1f5f9; font-weight: 600; color: #334155; width: 22%; }
      .info-val { font-weight: 800; color: #0f172a; width: 28%; }
      .bird-th { background: #e2e8f0; font-weight: 800; color: #0f172a; text-align: center; }
      .agg-row td { background: #f8fafc; font-weight: 800; font-size: 12px; }
      .rules { margin-top: 12px; font-size: 10.5px; line-height: 1.5; color: #1e293b; }
      .rules h4 { margin: 0 0 4px 0; font-size: 12px; font-weight: 800; color: #0f172a; }
      .rules ol { margin: 0; padding-left: 18px; }
      .signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-top: 34px; text-align: center; font-size: 11px; font-weight: 700; color: #1e293b; }
      .sign-line { border-top: 1px solid #334155; padding-top: 5px; }
    </style>
  </head>


  <body>
    <div class="outer">
      <div class="inner">
        <div class="header">
          <div style="flex:1;">
            <h1 class="title">${tournament.name}</h1>
            <div class="sub">KASHMIR HIGH-FLYER PIGEON ASSOCIATION</div>
            <div class="org">Organised by: <strong>${tournament.organiser}</strong> • Helpline: <strong>${tournament.phone}</strong></div>
          </div>
          <div>${pigeonSvg}</div>
          <div class="meta-box">
            <div>Entry No: <strong>#${serial}</strong></div>
            <div>Reg. Date: <strong>${regDate}</strong></div>
            <div>Fees: <strong style="color:${isPaid ? '#065f46' : '#b45309'};">${feeDisplay}</strong></div>
          </div>
        </div>

        <div class="prizes">
          <div class="prize-card"><div class="prize-lbl">1st Prize (Champion)</div><div class="prize-val">${tournament.prize1 || '-'}</div></div>
          <div class="prize-card"><div class="prize-lbl">2nd Prize (Runner-Up)</div><div class="prize-val">${tournament.prize2 || '-'}</div></div>
          <div class="prize-card"><div class="prize-lbl">3rd Prize</div><div class="prize-val">${tournament.prize3 || '-'}</div></div>
        </div>

        <div class="sec-bar">
          <span>1. Participant &amp; Loft GPS Registration Details</span>
          <span>${count}-Bird High-Flyer Category • Flight Date: ${flightDate}</span>
        </div>
        <table>
          <tr>
            <td class="info-lbl">Participant / Loft Name</td><td class="info-val">${loft.loftName || '-'}</td>
            <td class="info-lbl">Ustad / Club Affiliation</td><td class="info-val">${loft.ustad || '-'}</td>
          </tr>
          <tr>
            <td class="info-lbl">District</td><td class="info-val">${loft.district || '-'}</td>
            <td class="info-lbl">Contact Mobile</td><td class="info-val">${loft.phone || '-'}</td>
          </tr>
          <tr>
            <td class="info-lbl">Loft GPS Latitude</td><td class="info-val">${loft.lat ? `${loft.lat}° N` : '-'}</td>
            <td class="info-lbl">Loft GPS Longitude</td><td class="info-val">${loft.lng ? `${loft.lng}° E` : '-'}</td>
          </tr>
          <tr>
            <td class="info-lbl">Entry Serial No.</td><td class="info-val">#${serial}</td>
            <td class="info-lbl">Assigned Munsif</td><td class="info-val">${loft.munsif || 'Pending'}</td>
          </tr>
        </table>

        <div class="sec-bar">
          <span>2. Bird Identification &amp; Flight Timing Log</span>
          <span>Udaan: ${udaan12} • Cut-off: ${cutoff12}</span>
        </div>
        <table>
          <thead>
            <tr>
              <th class="bird-th" style="width:44px;">S.No</th>
              <th class="bird-th" style="text-align:left;">Pigeon Name / Color / Mark</th>
              <th class="bird-th" style="width:24%;">Ring No. / Wing Stamp</th>
              <th class="bird-th" style="width:16%;">Udaan Time</th>
              <th class="bird-th" style="width:18%;">Baithak Time</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr class="agg-row">
              <td colspan="4" style="text-align:right;">Aggregate Official Flight Duration:</td>
              <td style="text-align:center;">${totalText}</td>
            </tr>
          </tbody>
        </table>

        <div class="rules">
          <h4>3. Official Tournament Rules &amp; Referee Guidelines</h4>
          <ol>
            <li>Only stamped birds per registered loft are eligible for official Udaan (${udaan12}) and Baithak (Cut-off: ${cutoff12}) scoring.</li>
            <li>Loft GPS coordinates (${loft.lat || '-'}° N, ${loft.lng || '-'}° E) are verified by the Tournament Committee prior to morning Udaan whistle (7-min release limit).</li>
            <li>Baithak time is recorded when the bird touches the primary loft platform and counted only after verified cage entry without outside assistance.</li>
            <li>Any bird landing before Border Time (${border12}) or tampering with wing stamps results in immediate disqualification.</li>
            <li>By signing this official document, the participant accepts all recorded timings and referee decisions as final, and no claims or allegations of cheating will be entertained afterward.</li>
          </ol>
        </div>

        <div class="signs">
          <div class="sign-line">Participant / Loft Owner Signature</div>
          <div class="sign-line">Assigned Referee (Munsif) Signature</div>
          <div class="sign-line">Tournament Committee / Organiser Stamp</div>
        </div>
      </div>
    </div>
    <script>window.onload = () => { window.print(); };</script>
  </body>
  </html>`;

  const w = window.open('', '_blank', 'width=850,height=1100');
  if (!w) return alert('Please allow pop-ups in your browser to print the Entry Form.');
  w.document.open();
  w.document.write(html);
  w.document.close();
}
