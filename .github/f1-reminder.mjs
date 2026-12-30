// Amounts and names are never sent from here: the app on the phone writes the message itself.
export function isLastWeekday(day) { // day: YYYY-MM-DD
  const d = new Date(day + 'T00:00:00Z'), w = d.getUTCDay();
  if (w === 0 || w === 6) return false;
  const next = new Date(d); next.setUTCDate(d.getUTCDate() + (w === 5 ? 3 : 1));
  return next.getUTCMonth() !== d.getUTCMonth();
}
export function parse(code) {
  const c = JSON.parse(Buffer.from(code.trim(), 'base64url').toString());
  if (!c.s?.endpoint?.startsWith('https://') || !c.s.keys?.auth || !c.s.keys?.p256dh || !c.pub || !c.key) throw Error('bad code');
  return c;
}
async function main() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
  if (process.env.FORCE !== 'true' && !isLastWeekday(today)) return console.log(today, 'is not the last weekday. Nothing sent.');
  if (!process.env.F1_REMINDER) return console.log('No F1_REMINDER secret yet. Nothing sent.');
  let c; try { c = parse(process.env.F1_REMINDER); } catch { console.log('::error::F1_REMINDER is not a complete setup code. Copy it from the app again.'); process.exit(1); }
  const { default: push } = await import('web-push');
  try {
    const r = await push.sendNotification(c.s, 'reminder', { TTL: 86400, urgency: 'high', vapidDetails: { subject: 'https://mazer321-cloud.github.io', publicKey: c.pub, privateKey: c.key } });
    console.log('Sent, status', r.statusCode);
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) return console.log('Reminders are switched off on the phone. Nothing sent.');
    console.log('::error::Push failed, status', e.statusCode ?? 'none'); process.exit(1);
  }
}
if (process.argv[1]?.endsWith('f1-reminder.mjs')) await main();
