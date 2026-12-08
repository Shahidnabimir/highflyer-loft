export function printEntrySheet(loft, tournament) {
  const count = Number(tournament.birdsCount) || 7;
  const rows = Array.from({ length: count }, (_, i) => {
    const p = loft.pigeonList?.[i] || {};
    return `<tr>
      <td style="text-align:center;font-weight:bold">${i + 1}</td>
      <td>${p.breed || '&nbsp;'}</td><td>${p.ring || '&nbsp;'}</td>
      <td>${tournament.releaseTime || ''}</td><td>${loft.birds?.[i] || '&nbsp;'}</td><td>&nbsp;</td><td>&nbsp;</td>
    </tr>`;
  }).join('');

  const w = window.open('', '_blank', 'width=850,height=950');
  if (!w) return alert('Allow pop-ups to print the entry sheet.');

  w.document.write(`<!DOCTYPE html><html><head><title>Entry Sheet - ${loft.loftName}</title>
  <style>
    body{font-family:Arial,sans-serif;font-size:11px;margin:14px;color:#111}
    .hdr{border:2px solid #1e3a8a;text-align:center;padding:8px;margin-bottom:6px}
    .hdr h2{margin:0;color:#1e3a8a;font-size:16px}
    .sec{background:#1e3a8a;color:#fff;font-weight:bold;padding:4px 8px;margin-top:7px}
    table{width:100%;border-collapse:collapse}
    td,th{border:1px solid #94a3b8;padding:5px;text-align:left}
    th{background:#e2e8f0}
    .rules{border:2.5px solid #000;padding:8px;margin-top:8px;font-weight:bold;font-size:11px;line-height:1.5;background:#f8fafc}
    .sig td{height:52px;vertical-align:bottom;text-align:center;font-weight:bold;width:33%;border:1.5px solid #000}
  </style></head><body>
  <div class="hdr"><h2>${tournament.name.toUpperCase()} — ENTRY & FLIGHT LOG</h2>
  <div>Organiser: <b>${tournament.organiser || '-'}</b> (${tournament.phone || '-'}) | Match Date: <b>${tournament.matchDate || '-'}</b></div></div>
  <div class="sec">1. PARTICIPANT, LOFT GPS & MUNSIF DETAILS</div>
  <table>
    <tr><td><b>Form / Serial No.:</b> ${loft.serialNo || '01'}</td><td><b>Loft / Owner Name:</b> ${loft.loftName}</td><td><b>Father's Name:</b> ${loft.fatherName || '-'}</td></tr>
    <tr><td><b>Ustad / Khaleefa:</b> ${loft.ustad || '-'}</td><td><b>Mobile / WhatsApp:</b> ${loft.phone || '-'}</td><td><b>Fee / Status:</b> ${loft.feeReceipt || '-'} (${loft.payStatus || 'PAID'})</td></tr>
    <tr><td colspan="2"><b>Loft GPS Coordinates:</b> Lat: ${loft.lat || '-'} | Lng: ${loft.lng || '-'}</td><td><b>Assigned Munsif:</b> ${loft.munsif || '______________________'}</td></tr>
  </table>
  <div class="sec">2. PRIZE POOL & PARTICIPATING BIRDS (${count} BIRDS)</div>
  <table><tr><td><b>1st Prize:</b> ${tournament.prize1 || '-'}</td><td><b>2nd Prize:</b> ${tournament.prize2 || '-'}</td><td><b>3rd Prize:</b> ${tournament.prize3 || '-'}</td></tr></table>
  <div class="sec">3. BIRD IDENTIFICATION & FLIGHT TIMING LOG</div>
  <table>
    <thead><tr><th style="width:28px">#</th><th>Breed / Color & Markings</th><th>Ring No. / Wing Stamp (Mohar)</th><th>Udaan</th><th>Baithak</th><th>Total (Hrs:Mins)</th><th>Status / Remarks</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <table><tr><td><b>Total Released:</b> _____</td><td><b>Valid Landings:</b> _____</td><td><b>Grand Total Time:</b> ___ Hrs ___ Mins</td></tr></table>
  <div class="rules">
    <div style="text-decoration:underline;margin-bottom:4px;font-size:12px">OFFICIAL TOURNAMENT RULES & DECLARATION (STRICT COMPLIANCE):</div>
    • UDAAN (RELEASE): ${tournament.releaseTime || '-'} — BIRDS MUST BE RELEASED & LOCKED WITHIN 7 MINUTES OF UDAAN OR LOFT IS CANCELLED.<br/>
    • BORDER LINE: ${tournament.borderLine || '-'} | CUT-OFF TIME (BAITHAK LIMIT): ${tournament.endTime || '-'} | COMPETING BIRDS: ${count} BIRDS.<br/>
    • ALL BIRDS MUST CARRY OFFICIAL WING STAMP (MOHAR) & LAND AT REGISTERED LOFT GPS (${loft.lat || '-'}, ${loft.lng || '-'}).<br/>
    ${tournament.rules ? `• ADDITIONAL RULES: ${tournament.rules.toUpperCase()}<br/>` : ''}• ANY OUTSIDE INTERFERENCE OR RULE VIOLATION LEADS TO IMMEDIATE DISQUALIFICATION. REFEREE DECISION IS FINAL.
  </div>
  <table class="sig" style="margin-top:8px"><tr>
    <td>Participant / Loft Owner Signature</td><td>Assigned Referee (Munsif) Signature</td><td>Tournament Organiser Stamp</td>
  </tr></table>
  <script>window.onload=()=>window.print();</script></body></html>`);
  w.document.close();
}
