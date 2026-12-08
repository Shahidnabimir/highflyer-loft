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
    .sig td{height:52px;vertical-align:bottom;text-align:center;font-weight:bold;width:33%}
  </style></head><body>
  <div class="hdr"><h2>${tournament.name.toUpperCase()} — ENTRY & FLIGHT LOG</h2>
  <div>Organiser: <b>${tournament.organiser || '-'}</b> (${tournament.phone || '-'}) | Official Registration & Referee Sheet</div></div>
  <div class="sec">1. TOURNAMENT SCHEDULE, RULES & PRIZE POOL</div>
  <table>
    <tr><td><b>Match Date:</b> ${tournament.matchDate || '-'}</td><td><b>Reg End Date:</b> ${tournament.regEndDate || '-'}</td><td><b>Birds Participating:</b> ${count} Birds</td></tr>
    <tr><td><b>Release (Udaan):</b> ${tournament.releaseTime || '-'}</td><td><b>Border Line:</b> ${tournament.borderLine || '-'}</td><td><b>Cut-Off Time:</b> ${tournament.endTime || '-'}</td></tr>
    <tr><td><b>1st Prize:</b> ${tournament.prize1 || '-'}</td><td><b>2nd Prize:</b> ${tournament.prize2 || '-'}</td><td><b>3rd Prize:</b> ${tournament.prize3 || '-'}</td></tr>
  </table>
  <div class="sec">2. PARTICIPANT, LOFT GPS & MUNSIF DETAILS</div>
  <table>
    <tr><td><b>Form / Serial No.:</b> ${loft.serialNo || '________'}</td><td><b>Loft / Owner Name:</b> ${loft.loftName}</td><td><b>Father's Name:</b> ${loft.fatherName || '-'}</td></tr>
    <tr><td><b>Ustad / Khaleefa:</b> ${loft.ustad || '-'}</td><td><b>Mobile / WhatsApp:</b> ${loft.phone || '-'}</td><td><b>Fee / Status:</b> ${loft.feeReceipt || '-'} (${loft.payStatus || 'PAID'})</td></tr>
    <tr><td colspan="2"><b>Loft GPS (Anti-Cheat):</b> Lat: ${loft.lat || '-'} | Lng: ${loft.lng || '-'}</td><td><b>Assigned Munsif:</b> ${loft.munsif || '______________________'}</td></tr>
  </table>
  <div class="sec">3. BIRD IDENTIFICATION & FLIGHT TIMING LOG (${count} BIRDS — SUBMIT 1 DAY BEFORE MATCH)</div>
  <table>
    <thead><tr><th style="width:28px">#</th><th>Breed / Color & Markings</th><th>Ring No. / Wing Stamp (Mohar)</th><th>Udaan</th><th>Baithak</th><th>Total (Hrs:Mins)</th><th>Status / Remarks</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <table><tr><td><b>Total Released:</b> _____</td><td><b>Valid Landings:</b> _____</td><td><b>Grand Total Time:</b> ___ Hrs ___ Mins</td></tr></table>
  <div class="sec">4. DECLARATION & OFFICIAL SIGNATURES</div>
  <div style="border:1px solid #94a3b8;padding:5px;font-size:10px">
    • Munsif name and pigeon ring/stamp details must be submitted 1 day before match day.<br/>
    • Birds must land strictly at the registered loft GPS rooftop/platform (Jaal) before cut-off time.
  </div>
  <table class="sig" style="margin-top:6px"><tr>
    <td>Participant / Loft Owner Signature</td><td>Assigned Referee (Munsif) Signature</td><td>Tournament Organiser Stamp</td>
  </tr></table>
  <script>window.onload=()=>window.print();</script></body></html>`);
  w.document.close();
}
