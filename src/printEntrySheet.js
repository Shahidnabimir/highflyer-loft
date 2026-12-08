import { calcBirdMinutes, formatHrsMins, getLoftDate } from './tournamentUtils.js';

export function printEntrySheet(loft, tournament) {
  const count = Number(tournament.birdsCount) || 7;
  const fDate = getLoftDate(tournament, loft) || tournament.matchDate || '-';
  const totalStr = loft.totalMinutes > 0 ? formatHrsMins(loft.totalMinutes) : '___ Hrs ___ Mins';
  const rows = Array.from({ length: count }, (_, i) => {
    const p = loft.pigeonList?.[i] || {};
    const land = loft.birds?.[i] && loft.birds[i] !== 'VOID' ? loft.birds[i] : '';
    const mins = calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, land);
    return `<tr>
      <td><b>#${i + 1}</b></td><td>${p.ring || '&nbsp;'}</td><td>${p.breed || '&nbsp;'}</td>
      <td>${p.stamp || '&nbsp;'}</td><td>${tournament.releaseTime || ''}</td><td>${land || '&nbsp;'}</td>
      <td><b>${mins > 0 ? formatHrsMins(mins) : land ? 'CUT' : '&nbsp;'}</b></td>
    </tr>`;
  }).join('');

  const w = window.open('', '_blank', 'width=880,height=960');
  if (!w) return alert('Allow pop-ups to print the entry sheet.');

  w.document.write(`<!DOCTYPE html><html><head><title>Entry Sheet - ${loft.loftName}</title>
  <style>
    body{font-family:Arial,sans-serif;font-size:11px;margin:14px;color:#0f172a}
    .hdr{border:2px solid #064e3b;border-radius:6px;padding:10px;background:#f0fdf4;display:flex;justify-content:space-between;align-items:center}
    .hdr h2{margin:2px 0;font-size:16px;color:#064e3b}
    .meta{text-align:right;background:#fff;border:1px solid #064e3b;padding:6px 10px;border-radius:5px;font-size:11px}
    .prizes{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}
    .pbox{border:1.5px solid #cbd5e1;border-top:3px solid #064e3b;padding:6px;border-radius:4px;background:#fffbeb}
    .sec{background:#064e3b;color:#fff;font-weight:bold;padding:5px 8px;margin-top:8px;border-radius:4px 4px 0 0;display:flex;justify-content:space-between}
    .grid{display:grid;grid-template-columns:1fr 1fr;border:1px solid #cbd5e1;border-top:none}
    .cell{padding:5px 8px;border-bottom:1px solid #e2e8f0;border-right:1px solid #e2e8f0;display:flex;justify-content:space-between}
    table{width:100%;border-collapse:collapse}
    td,th{border:1px solid #cbd5e1;padding:5px 6px;text-align:left}
    th{background:#f1f5f9;font-weight:bold}
    .rules{border:2px solid #0f172a;padding:8px;margin-top:8px;font-weight:bold;font-size:10.5px;line-height:1.55;background:#f8fafc;border-radius:4px}
    .sig td{height:48px;vertical-align:bottom;text-align:center;font-weight:bold;width:33%;border:1.5px solid #0f172a}
  </style></head><body>
  <div class="hdr">
    <div><small style="color:#065f46;font-weight:bold">KASHMIR HIGH-FLYER PIGEON ASSOCIATION</small>
      <h2>${tournament.name.toUpperCase()}</h2>
      <div>Organised by: <b>${tournament.organiser || '-'}</b> · Helpline: <b>${tournament.phone || '-'}</b></div></div>
    <div class="meta"><div>Entry No: <b>#${loft.serialNo || '01'}</b></div><div>Date: <b>${fDate}</b></div><div>Total Air Time: <b>${totalStr}</b></div></div>
  </div>
  <div class="prizes">
    <div class="pbox"><small>1st Prize (Champion)</small><div style="font-weight:bold;margin-top:2px">${tournament.prize1 || '-'}</div></div>
    <div class="pbox"><small>2nd Prize (Runner-Up)</small><div style="font-weight:bold;margin-top:2px">${tournament.prize2 || '-'}</div></div>
    <div class="pbox"><small>3rd Prize</small><div style="font-weight:bold;margin-top:2px">${tournament.prize3 || '-'}</div></div>
    <div class="pbox"><small>Last Baithak Special</small><div style="font-weight:bold;margin-top:2px">${tournament.prizeSpecial || 'Day 1 Latest 1st Bird'}</div></div>
  </div>
  <div class="sec"><span>1. Participant & Loft GPS Registration Details</span><span>${count}-Bird High-Flyer Category</span></div>
  <div class="grid">
    <div class="cell"><span>Participant / Loft Name</span><b>${loft.loftName}</b></div>
    <div class="cell"><span>Ustad / Club Affiliation</span><b>${loft.ustad || '-'}</b></div>
    <div class="cell"><span>District</span><b>${loft.district || '-'}</b></div>
    <div class="cell"><span>Contact Mobile</span><b>${loft.phone || '-'}</b></div>
    <div class="cell"><span>Loft GPS Latitude</span><b>${loft.lat || '-'}° N</b></div>
    <div class="cell"><span>Loft GPS Longitude</span><b>${loft.lng || '-'}° E</b></div>
    <div class="cell"><span>Entry Serial No.</span><b>#${loft.serialNo || '01'}</b></div>
    <div class="cell"><span>Assigned Munsif</span><b>${loft.munsif || 'Pending'}</b></div>
  </div>
  <div class="sec"><span>2. Bird Identification & Flight Timing Log</span><span>Udaan: ${tournament.releaseTime} · Cut-off: ${tournament.endTime}</span></div>
  <table>
    <thead><tr><th>Bird #</th><th>Ring Band ID</th><th>Variety / Color</th><th>Official Stamp</th><th>Udaan Time</th><th>Baithak Time</th><th>Total Duration</th></tr></thead>
    <tbody>${rows}
    <tr style="background:#ecfdf5"><td colspan="6" style="text-align:right;font-weight:bold">Aggregate ${count}-Bird Official Flight Duration</td><td style="font-weight:bold;color:#065f46">${totalStr}</td></tr></tbody>
  </table>
  <div class="rules">
    <div style="text-decoration:underline;margin-bottom:3px">3. Official Tournament Rules & Referee Guidelines:</div>
    1. Only ${count} stamped birds per registered loft are eligible for official Udaan (${tournament.releaseTime || '-'}) and Baithak (Cut-off: ${tournament.endTime || '-'}) scoring.<br/>
    2. Loft GPS coordinates (${loft.lat || '-'}° N, ${loft.lng || '-'}° E) are verified by the Tournament Committee prior to morning Udaan whistle (7-min release limit).<br/>
    3. Baithak time is recorded when the bird touches the primary loft platform and counted only after verified cage entry without outside assistance.<br/>
    4. Any bird landing before Border Time (${tournament.borderLine || '-'}) or tampering with wing stamps results in immediate disqualification.
  </div>
  <table class="sig" style="margin-top:8px"><tr>
    <td>Participant / Loft Owner Signature</td><td>Assigned Referee (Munsif) Signature</td><td>Tournament Committee / Organiser Stamp</td>
  </tr></table>
  <script>window.onload=()=>window.print();</script></body></html>`);
  w.document.close();
}
