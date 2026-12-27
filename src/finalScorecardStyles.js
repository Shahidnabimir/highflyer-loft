export const FINAL_SCORECARD_CSS = `
  @page { size: A4 landscape; margin: 10mm; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; background: #fff; }
  .outer { border: 3px solid #065f46; padding: 4px; }
  .inner { border: 1.5px solid #065f46; padding: 12px 16px; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #065f46; padding-bottom: 8px; gap: 12px; }
  .title { font-size: 23px; font-weight: 900; color: #065f46; margin: 0; text-transform: uppercase; letter-spacing: 0.5px; }
  .under-rules { font-size: 11.5px; font-weight: 800; color: #047857; margin-top: 2px; text-transform: uppercase; }
  .org { font-size: 11px; color: #1e293b; margin-top: 3px; font-weight: 600; }
  .meta-box { border: 1.5px solid #065f46; border-radius: 6px; padding: 6px 10px; font-size: 11px; line-height: 1.5; background: #f8fafc; min-width: 220px; }
  .prizes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin: 8px 0; }
  .prize-card { border: 1px solid #94a3b8; border-radius: 6px; padding: 5px 6px; text-align: center; background: #f8fafc; }
  .prize-lbl { font-size: 9px; font-weight: 700; color: #475569; }
  .prize-val { font-size: 12.5px; font-weight: 900; color: #0f172a; margin-top: 2px; }
  .bahadur-banner { background: #fef2f2; border: 1.5px solid #dc2626; border-radius: 6px; padding: 6px 10px; font-size: 11px; color: #991b1b; margin-bottom: 8px; text-align: center; }
  .sec-bar { background: #065f46; color: #fff; padding: 5px 10px; font-size: 11.5px; font-weight: 800; display: flex; justify-content: space-between; }
  table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
  th, td { border: 1px solid #64748b; padding: 5px 6px; }
  .bird-th { background: #e2e8f0; font-weight: 800; color: #0f172a; text-align: center; }
  .signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 24px; text-align: center; font-size: 11px; font-weight: 700; color: #1e293b; }
  .sign-line { border-top: 1px solid #334155; padding-top: 4px; }
`;

export const PIGEON_BADGE_SVG = `<svg width="60" height="60" viewBox="0 0 64 64" fill="none" xmlns="http://w3.org"><circle cx="32" cy="32" r="30" fill="#ecfdf5" stroke="#065f46" stroke-width="2"/><path d="M44 21C41 16 34 15 29 19C25 22 23 27 18 31L11 35L19 37L15 44L25 40C31 42 39 39 43 32C45 28 46 24 44 21Z" fill="#065f46"/><path d="M44 21L50 22L45 25Z" fill="#d97706"/><circle cx="41" cy="21" r="1.5" fill="#fff"/><path d="M27 40L25 48M32 40L31 48" stroke="#b45309" stroke-width="2" stroke-linecap="round"/></svg>`;
