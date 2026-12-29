const {createHash} = require('node:crypto');

const site = 'https://raiaportfolio.vercel.app';
const emailPattern = /^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/;
const hash = value => createHash('sha256').update(value).digest('hex');

// Best effort per warm function instance. Store only short-lived digests and counters.
const recent = new Map();
function reserve(key, limit, ttl) {
  const now = Date.now();
  let item = recent.get(key);
  if (!item || item.until <= now) {
    if (recent.size >= 2048) recent.delete(recent.keys().next().value);
    item = {count:0, until:now + ttl};
    recent.set(key, item);
  }
  if (item.count >= limit) return Math.ceil((item.until - now) / 1000);
  item.count++;
  return 0;
}

module.exports = async function contact(req, res) {
  res.setHeader('Cache-Control','no-store');
  const respond = status => res.status(status).json({success:status === 200});
  if (req.method !== 'POST') {
    res.setHeader('Allow','POST');
    return respond(405);
  }
  const headers = req.headers;
  if (headers.origin !== site || (headers['sec-fetch-site'] && headers['sec-fetch-site'] !== 'same-origin')) {
    return respond(403);
  }
  if (!/^application\/json(?:;|$)/i.test(headers['content-type'] || '')) return respond(415);
  if (Number(headers['content-length']) > 12288) return respond(413);

  const formId = process.env.PORTFOLIO_FORM_ID?.trim();
  if (!formId || !/^[a-zA-Z0-9_-]+$/.test(formId)) return respond(503);

  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return respond(400);
  if (body._honey) return respond(200); // Silently discard automated submissions.
  if (Object.keys(body).some(key => !['name','email','message','_honey'].includes(key))) return respond(400);
  if (['name','email','message'].some(key => typeof body[key] !== 'string')) return respond(400);

  const name = body.name.trim();
  const email = body.email.trim();
  const message = body.message.trim();
  if (!name || name.length > 80 || /[\x00-\x1f\x7f]/.test(body.name) ||
      email.length > 254 || !emailPattern.test(email) || /[\x00-\x1f\x7f]/.test(body.email) ||
      !message || message.length > 1500 || (message.match(/(?:https?:\/\/|www\.)\S+/gi) || []).length > 3) {
    return respond(400);
  }

  const ip = headers['x-real-ip'] || headers['x-vercel-forwarded-for'] || 'unknown';
  const duplicate = hash(JSON.stringify([email.toLowerCase(), message]));
  const wait = reserve(hash(ip), 4, 600000) || reserve(duplicate, 1, 120000);
  if (wait) {
    res.setHeader('Retry-After', String(wait));
    return respond(429);
  }

  // Preserve names that don't fit Forminit's stricter sender-name format.
  const sender = {email};
  const blocks = [{type:'sender', properties:sender}];
  if (/^[\p{L}\p{N} ._'-]+$/u.test(name)) sender.fullName = name;
  else blocks.push({type:'text', name:'contactName', value:name});
  blocks.push({type:'text', name:'message', value:message});

  try {
    const result = await fetch('https://forminit.com/f/' + formId, {
      method:'POST',
      headers:{Accept:'application/json', 'Content-Type':'application/json', Referer:site+'/'},
      body:JSON.stringify({blocks}),
      redirect:'error',
      signal:AbortSignal.timeout(15000)
    });
    if (!result.ok) {
      recent.delete(duplicate);
      console.warn('Contact provider rejected submission', result.status);
      if (result.status === 429) {
        res.setHeader('Retry-After', '10');
        return respond(429);
      }
      return respond(502);
    }
    const data = await result.json();
    if (data?.success === true) return respond(200);
    recent.delete(duplicate);
    console.warn('Contact provider did not accept submission');
  } catch {
    // A timeout may still deliver. Keep the duplicate guard without logging personal data.
    console.warn('Contact provider did not confirm submission');
  }
  return respond(502);
};
