import { formatTime12h, getReleaseStatus, getBahadurPigeon, calcBirdMinutes, formatHrsMins } from './tournamentUtils.js';

export function printFinalScorecard(tournament) {
  const count = Number(tournament.birdsCount) || 7;
  const udaan12 = formatTime12h(tournament.releaseTime);
  const border12 = formatTime12h(tournament.borderLine);
  const cutoff12 = formatTime12h(tournament.endTime);
  const windowStr = tournament.matchEndDate && tournament.matchEndDate !== tournament.matchDate
    ? `${tournament.matchDate} to ${tournament.matchEndDate}` : tournament.matchDate;

  const bahadur = getBahadurPigeon(tournament);
  const bahadurPrize = tournament.bahadurPigeon || tournament.bahadurPigeonPrize;

  const sorted = [...(tournament.lofts || [])].sort((a, b) => {
    const aOut = getReleaseStatus(tournament, a).isCancelled ? 1 : 0;
    const bOut = getReleaseStatus(tournament, b).isCancelled ? 1 : 0;
    return aOut !== bOut ? aOut - bOut : (b.totalMinutes || 0) - (a.totalMinutes || 0);
  });

  const pigeonSvg = `
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://w3.org">
      <circle cx="32" cy="32" r="30" fill="#ecfdf5" stroke="#065f46" stroke-width="2"/>
      <path d="M44 21C41 16 34 15 29 19C25 22 23 27 18 31L11 35L19 37L15 44L25 40C31 42 39 39 43 32C45 28 46 24 44 21Z" fill="#065f46"/>
      <path d="M44 21L50 22L45 25Z" fill="#d97706"/>
      <circle cx="41" cy="21" r="1.5" fill="#fff"/>
      <path d="M27 40L25 48M32 40L31 48" stroke="#b45309" stroke-width="2" stroke-linecap="round"/>
    </svg>`;

  const birdHeaders = Array.from({ length: count }, (_, i) => `<th class="bird-th">Bird ${i + 1}</th>`).join('');

  const rowsHtml = sorted.map((loft, rank) => {
    const out = getReleaseStatus(tournament, loft).isCancelled;
    const cells = Array.from({ length: count }, (_, i) => {
      const t = loft.birds?.[i];
      if (out) return `<td style="text-align:center;color:#dc2626;">OUT</td>`;
      if (t === 'VOID') return `<td style="text-align:center;color:#dc2626;font-weight:700;">VOID</td>`;
      if (!t) return `<td style="text-align:center;color:#94a3b8;">-</td>`;
      const mins = calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t);
      return `<td style="text-align:center;"><strong>${formatTime12h(t)}</strong><br/><span style="font-size:9.5px;color:${mins > 0 ? '#065f46' : '#dc2626'};">${mins > 0 ? formatHrsMins(mins) : 'CUT'}</span></td>`;
    }).join('');

    return `
      <tr style="background:${out ? '#fef2f2' : rank === 0 && loft.totalMinutes > 0 ? '#fefce8' : '#fff'};">
        <td style="text-align:center;font-weight:800;">${out ? 'OUT' : `#${rank + 1}`}</td>
        <td><strong>${loft.loftName}</strong><br/><span style="font-size:10px;color:#475569;">(${loft.district || '-'}) • Form #${loft.serialNo || '01'}</span></td>
        ${cells}
        <td style="text-align:center;font-weight:900;color:${out ? '#dc2626' : '#065f46'};">${out ? 'OUT (>7m)' : formatHrsMins(loft.totalMinutes)}</td>
      </tr>`;
  }).join('');

  const html = `<!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8" />
    <title>Official Result - ${tournament.name}</title>
    <style>
      @page { size: A4 landscape; margin: 10mm; }
      body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; background: #fff; }
      .outer { border: 3px solid #065f46; padding: 4px; }
      .inner { border: 1.5px solid #065f46; padding: 12px 16px; }
      .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #065f46; padding-bottom: 8px; gap: 12px; }
      .title { font-size: 24px; font-weight: 900; color: #065f46; margin: 0; text-transform: uppercase; letter-spacing: 0.5px; }
      .sub { font-size: 11px; font-weight: 800; color: #047857; margin-top: 2px; text-transform: uppercase; }
      .org { font-size: 11px; color: #1e293b; margin-top: 3px; font-weight: 600; }
      .meta-box { border: 1.5px solid #065f46; border-radius: 6px; padding: 6px 10px; font-size: 11px; line-height: 1.5; background: #f8fafc; min-width: 210px; }
      .prizes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 8px 0; }
      .prize-card { border: 1px solid #94a3b8; border-radius: 6px; padding: 5px 8px; text-align: center; background: #f8fafc; }
      .prize-lbl { font-size: 9.5px; font-weight: 700; color: #475569; }
      .prize-val { font-size: 13px; font-weight: 900; color: #0f172a; margin-top: 2px; }
      .bahadur-banner { background: #fef2f2; border: 1.5px solid #dc2626; border-radius: 6px; padding: 6px 10px; font-size: 11.5px; color: #991b1b; margin-bottom: 8px; text-align: center; }
      .sec-bar { background: #065f46; color: #fff; padding: 5px 10px; font-size: 11.5px; font-weight: 800; display: flex; justify-content: space-between; }
      table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
      th, td { border: 1px solid #64748b; padding: 5px 6px; }
      .bird-th { background: #e2e8f0; font-weight: 800; color: #0f172a; text-align: center; }
      .signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 26px; text-align: center; font-size: 11px; font-weight: 700; color: #1e293b; }
      .sign-line { border-top: 1px solid #334155; padding-top: 4px; }
    </style>
  </head>


  <body>
    <div class="outer">
      <div class="inner">
        <div class="header">
          <div style="flex:1;">
            <h1 class="title">${tournament.name}</h1>
            <div class="sub">OFFICIAL TOURNAMENT RESULT &amp; FINAL SCORECARD</div>
            <div class="org">Organised by: <strong>${tournament.organiser}</strong> • Helpline: <strong>${tournament.phone}</strong></div>
          </div>
          <div>${pigeonSvg}</div>
          <div class="meta-box">
            <div>Match Window: <strong>${windowStr}</strong></div>
            <div>Udaan: <strong>${udaan12}</strong> | Border: <strong>${border12}</strong></div>
            <div>Cut-Off: <strong>${cutoff12}</strong> (${count} Birds)</div>
          </div>
        </div>

        <div class="prizes">
          <div class="prize-card"><div class="prize-lbl">1st Prize (Champion)</div><div class="prize-val">${tournament.prize1 || '-'}</div></div>
          <div class="prize-card"><div class="prize-lbl">2nd Prize (Runner-Up)</div><div class="prize-val">${tournament.prize2 || '-'}</div></div>
          <div class="prize-card"><div class="prize-lbl">3rd Prize</div><div class="prize-val">${tournament.prize3 || '-'}</div></div>
          <div class="prize-card" style="border-color:#dc2626;background:#fff5f5;"><div class="prize-lbl" style="color:#b91c1c;">Bahadur Pigeon Prize</div><div class="prize-val" style="color:#991b1b;">${bahadurPrize || '-'}</div></div>
        </div>

        ${bahadur ? `
          <div class="bahadur-banner">
            🦅 <strong>OFFICIAL BAHADUR PIGEON:</strong> <strong>${bahadur.birdName}</strong>${bahadur.ring ? ` (Ring: ${bahadur.ring})` : ''} — Owner: <strong>${bahadur.loftName}</strong> — Flight Time: <strong>${formatHrsMins(bahadur.mins)}</strong>
          </div>` : ''}

        <div class="sec-bar">
          <span>Final Loft Standings &amp; Official Baithak Timings</span>
          <span>Total Lofts: ${sorted.length}</span>
        </div>
        <table>
          <thead>
            <tr>
              <th class="bird-th" style="width:48px;">Rank</th>
              <th class="bird-th" style="text-align:left;min-width:140px;">Loft Owner (District)</th>
              ${birdHeaders}
              <th class="bird-th" style="width:90px;background:#065f46;color:#fff;">Total Time</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div class="signs">
          <div class="sign-line">Chief Referee / Munsif Coordinator</div>
          <div class="sign-line">Tournament Organiser Signature</div>
          <div class="sign-line">Association Official Stamp</div>
        </div>
      </div>
    </div>
    <script>window.onload = () => { window.print(); };</script>
  </body>
  </html>`;

  const w = window.open('', '_blank', 'width=1100,height=800');
  if (!w) return alert('Please allow pop-ups in your browser to download the Final Scorecard PDF.');
  w.document.open();
  w.document.write(html);
  w.document.close();
}
