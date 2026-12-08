import { getReleaseStatus, getLoftDate, calcBirdMinutes, formatHrsMins, getChampion } from './tournamentUtils.js';

export function printFinalScorecard(tournament) {
  const count = Number(tournament.birdsCount) || 7;
  const champ = getChampion(tournament.lofts);
  const sorted = [...(tournament.lofts || [])].sort((a, b) => {
    const aOut = getReleaseStatus(tournament, a).isCancelled ? 1 : 0;
    const bOut = getReleaseStatus(tournament, b).isCancelled ? 1 : 0;
    return aOut !== bOut ? aOut - bOut : (b.totalMinutes || 0) - (a.totalMinutes || 0);
  });

  const birdHeaders = Array.from({ length: count }, (_, i) => `<th>Bird ${i + 1}</th>`).join('');
  const rows = sorted.map((loft, rank) => {
    const out = getReleaseStatus(tournament, loft).isCancelled;
    const cells = Array.from({ length: count }, (_, i) => {
      const t = loft.birds?.[i], mins = calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t);
      if (out) return `<td>OUT</td>`;
      if (t === 'VOID') return `<td style="color:#dc2626">LOST</td>`;
      return `<td>${t ? `<b>${t}</b><br/><small>${mins > 0 ? formatHrsMins(mins) : 'BORDER'}</small>` : '-'}</td>`;
    }).join('');
    return `<tr style="background:${rank === 0 && !out && loft.totalMinutes > 0 ? '#fefce8' : '#fff'}">
      <td><b>${out ? '❌' : `#${rank + 1}`} ${loft.loftName}</b> (#${loft.serialNo || '01'})<br/><small>${loft.district || '-'} · Ustad: ${loft.ustad || '-'} · ${getLoftDate(tournament, loft)}</small></td>
      ${cells}
      <td style="font-weight:bold;color:${out ? '#dc2626' : '#065f46'}">${out ? 'CANCELLED' : formatHrsMins(loft.totalMinutes)}</td>
    </tr>`;
  }).join('');

  const w = window.open('', '_blank', 'width=960,height=900');
  if (!w) return alert('Allow pop-ups to download the Final Scorecard PDF.');

  w.document.write(`<!DOCTYPE html><html><head><title>Final Scorecard - ${tournament.name}</title>
  <style>
    body{font-family:Arial,sans-serif;font-size:11px;margin:14px;color:#0f172a}
    .hdr{border:2px solid #064e3b;border-radius:6px;padding:10px;background:#f0fdf4;display:flex;justify-content:space-between;align-items:center}
    .hdr h2{margin:2px 0;font-size:16px;color:#064e3b}
    .win{background:#fef9c3;border:1.5px solid #eab308;padding:8px;border-radius:6px;margin:8px 0;font-size:12px}
    table{width:100%;border-collapse:collapse;margin-top:6px}
    td,th{border:1px solid #cbd5e1;padding:5px;text-align:left;vertical-align:top}
    th{background:#064e3b;color:#fff}
    .sig td{height:46px;vertical-align:bottom;text-align:center;font-weight:bold;width:50%;border:1.5px solid #0f172a}
  </style></head><body>
  <div class="hdr">
    <div><small style="color:#065f46;font-weight:bold">OFFICIAL FINAL TOURNAMENT SCORECARD</small>
      <h2>${tournament.name.toUpperCase()}</h2>
      <div>Organiser: <b>${tournament.organiser || '-'}</b> (${tournament.phone || '-'}) | Udaan: <b>${tournament.releaseTime}</b> | Border: <b>${tournament.borderLine}</b> | Cut-off: <b>${tournament.endTime}</b></div></div>
    <div style="text-align:right;font-size:11px"><div>1st: <b>${tournament.prize1 || '-'}</b></div><div>2nd: <b>${tournament.prize2 || '-'}</b></div><div>3rd: <b>${tournament.prize3 || '-'}</b></div></div>
  </div>
  ${champ ? `<div class="win">🏆 <b>CHAMPION LOFT (1ST POSITION):</b> ${champ.loftName} (Form #${champ.serialNo || '01'}) — Total Flight Time: <b>${formatHrsMins(champ.totalMinutes)}</b></div>` : ''}
  <table><thead><tr><th>Rank & Loft Owner</th>${birdHeaders}<th>Line Total</th></tr></thead><tbody>${rows}</tbody></table>
  <table class="sig" style="margin-top:12px"><tr><td>Head Referee (Munsif) Verification</td><td>Tournament Organiser / President Stamp</td></tr></table>
  <script>window.onload=()=>window.print();</script></body></html>`);
  w.document.close();
}
