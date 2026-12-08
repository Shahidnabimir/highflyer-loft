export function printEntrySheet(loft, tournament) {
  const rows = Array.from({ length: Number(tournament.birdsCount) || 7 }, (_, i) => {
    const p = loft.pigeonList?.[i] || {};
    return `<tr>
      <td>${i + 1}</td><td>${p.breed || ''}</td><td>${p.ring || ''}</td>
      <td>${tournament.releaseTime || ''}</td><td>${loft.birds?.[i] || ''}</td><td></td><td></td>
    </tr>`;
  }).join('');

  const w = window.open('', '_blank', 'width=850,height=950');
  if (!w) return alert('Allow pop-ups to print the entry sheet.');

  w.document.write(`<!DOCTYPE html><html><head><title>Entry Sheet - ${loft.loftName}</title>
  <style>
    body{font-family:Arial,sans-serif;font-size:11px;margin:16px;color:#111}
    .hdr{border:2px solid #1e3a8a;text-align:center;padding:8px;margin-bottom:8px}
    .hdr h2{margin:0;color:#1e3a8a;font-size:16px}
    .sec{background:#1e3a8a;color:#fff;font-weight:bold;padding:4px 8px;margin-top:8px}
    table{width:100%;border-collapse:collapse}
    td,th{border:1px solid #94a3b8;padding:5px;text-align:left}
    th{background:#e2e8f0}
    .sig td{height:55px;vertical-align:bottom;text-align:center;font-weight:bold;width:33%}
  </style></head><body>
  <div class="hdr"><h2>PIGEON FLYING TOURNAMENT ENTRY & FLIGHT LOG</h2>
  <div>Official Registration, Wing Stamp Verification & Referee Timing Sheet</div></div>
  <table><tr>
    <td><b>Form / Serial No.:</b> ${loft.serialNo || '________'}</td>
    <td><b>Flight Date:</b> ${tournament.matchDate || ''}</td>
    <td><b>Cut-Off Time:</b> ${tournament.endTime || ''}</td>
  </tr></table>
  <div class="sec">1. PARTICIPANT & LOFT GPS DETAILS</div>
  <table>
    <tr><td><b>Loft / Owner Name:</b> ${loft.loftName}</td><td><b>Father's Name:</b> ${loft.fatherName || '-'}</td></tr>
    <tr><td><b>Ustad / Khaleefa / Club:</b> ${loft.ustad || '-'}</td><td><b>Mobile / WhatsApp:</b> ${loft.phone || '-'}</td></tr>
    <tr><td colspan="2"><b>Loft GPS Coordinates (Anti-Cheat):</b> Lat: ${loft.lat || '-'} | Lng: ${loft.lng || '-'}</td></tr>
  </table>
  <div class="sec">2. TOURNAMENT CATEGORY & ENTRY FEE</div>
  <table><tr>
    <td><b>Tournament:</b> ${tournament.name}</td>
    <td><b>Team Size:</b> ${tournament.birdsCount} Birds</td>
    <td><b>Fee / Receipt:</b> ${loft.feeReceipt || '-'} (${loft.payStatus || 'PAID'})</td>
    <td><b>Assigned Munsif:</b> ${loft.munsif || '-'}</td>
  </tr></table>
  <div class="sec">3. BIRD IDENTIFICATION & FLIGHT TIMING LOG</div>
  <table>
    <thead><tr><th>#</th><th>Breed / Color & Markings</th><th>Ring No. / Wing Stamp (Mohar)</th><th>Udaan</th><th>Baithak</th><th>Total (Hrs:Mins)</th><th>Status / Remarks</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <table><tr><td><b>Total Birds Released:</b> _____</td><td><b>Total Valid Landings:</b> _____</td><td><b>Grand Total Time:</b> ___ Hrs ___ Mins</td></tr></table>
  <div class="sec">4. RULES DECLARATION & OFFICIAL SIGNATURES</div>
  <div style="border:1px solid #94a3b8;padding:6px;font-size:10px">
    • All competing birds must carry the official committee wing stamp (Mohar) or ring verified prior to release.<br/>
    • Birds must land strictly at the registered loft GPS rooftop/platform (Jaal) before official cut-off time.
  </div>
  <table class="sig" style="margin-top:8px"><tr>
    <td>Participant / Loft Owner Signature</td><td>Assigned Referee (Munsif) Signature</td><td>Tournament Organizer / President Stamp</td>
  </tr></table>
  <script>window.onload=()=>window.print();</script></body></html>`);
  w.document.close();
}
