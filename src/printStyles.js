export const PRINT_SHEET_CSS = `
  @page { size: A4 portrait; margin: 10mm; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; background: #fff; }
  .outer { border: 3px solid #065f46; padding: 4px; }
  .inner { border: 1.5px solid #065f46; padding: 14px 16px; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #065f46; padding-bottom: 10px; gap: 12px; }
  .title { font-size: 22px; font-weight: 900; color: #065f46; margin: 0; text-transform: uppercase; line-height: 1.15; }
  .under-rules { font-size: 11.5px; color: #065f46; margin-top: 4px; font-weight: 800; text-transform: uppercase; }
  .org { font-size: 11px; color: #1e293b; margin-top: 4px; font-weight: 600; line-height: 1.4; }
  .meta-box { border: 1.5px solid #065f46; border-radius: 6px; padding: 7px 12px; font-size: 11.5px; line-height: 1.55; min-width: 190px; background: #f8fafc; flex-shrink: 0; }
  .prizes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; }
  .prize-card { border: 1px solid #94a3b8; border-radius: 6px; padding: 6px 8px; text-align: center; background: #f8fafc; }
  .prize-lbl { font-size: 10px; font-weight: 700; color: #475569; }
  .prize-val { font-size: 15px; font-weight: 900; color: #0f172a; margin-top: 2px; }
  .sec-bar { background: #065f46; color: #fff; padding: 5px 10px; font-size: 11.5px; font-weight: 800; display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  th, td { border: 1px solid #64748b; padding: 5.5px 8px; }
  .info-lbl { background: #f1f5f9; font-weight: 600; color: #334155; width: 22%; }
  .info-val { font-weight: 800; color: #0f172a; width: 28%; }
  .bird-th { background: #e2e8f0; font-weight: 800; color: #0f172a; text-align: center; }
  .agg-row td { background: #f8fafc; font-weight: 800; font-size: 12px; }
  .rules { margin-top: 10px; font-size: 10.5px; line-height: 1.48; color: #1e293b; }
  .rules h4 { margin: 0 0 4px 0; font-size: 12px; font-weight: 800; }
  .rules ol { margin: 0; padding-left: 18px; }
  .signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-top: 30px; text-align: center; font-size: 11px; font-weight: 700; }
  .sign-line { border-top: 1px solid #334155; padding-top: 5px; }
`;
