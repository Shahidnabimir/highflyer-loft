import emailjs from '@emailjs/browser';
import { formatTime12h } from './tournamentUtils.js';

const ADMIN_EMAIL = 'zoho5780@gmail.com';
const EMAILJS_SERVICE_ID = 'service_s2m1xaf';
const EMAILJS_TEMPLATE_ID = 'template_cbkwzvn';
const EMAILJS_PUBLIC_KEY = 'f5-_hqgKBMHPvfz2L';

export function sendNewTournamentAlert(formData, creatorEmail) {
  const createdTime = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const tot = Number(formData.totalBirds || formData.birdsCount) || 7;
  const cnt = Math.min(Number(formData.countedBirds) || tot, tot);

  const tourneyAlert = [
    '🏆 HIGH-FLYER LOFT — NEW TOURNAMENT CREATED',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    `   • Tournament Name  : ${formData.name}`,
    `   • Under Rules      : ${formData.underRules || '-'}`,
    `   • Organiser 1      : ${formData.organiser} (${formData.phone})`,
    `   • Organiser 2      : ${formData.organiser2 || '-'} (${formData.phone2 || '-'} | ${formData.partnerEmail || '-'})`,
    `   • Organiser 3      : ${formData.organiser3 || '-'} (${formData.phone3 || '-'})`,
    `   • Birds Format     : ${tot} Total (Best ${cnt} Counted)`,
    `   • Total Fee / Loft : ${formData.feePerLoft || '-'}`,
    `   • Match Window     : ${formData.matchDate} → ${formData.matchEndDate}`,
    `   • Udaan / Cut-Off  : ${formatTime12h(formData.releaseTime)} / ${formatTime12h(formData.endTime)}`,
    `   • Created By Gmail : ${creatorEmail} at ${createdTime}`,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
  ].join('\n');

  emailjs.send(
    EMAILJS_SERVICE_ID,
    EMAILJS_TEMPLATE_ID,
    { to_email: ADMIN_EMAIL, email: ADMIN_EMAIL, otp_code: tourneyAlert, otp: tourneyAlert, passcode: tourneyAlert, message: tourneyAlert },
    { publicKey: EMAILJS_PUBLIC_KEY }
  ).catch(() => {});
}
