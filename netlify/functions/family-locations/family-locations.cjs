// Serves the family map's household locations to logged-in visitors only.
// The data is committed encrypted (see scripts/encrypt-locations.mjs) and
// decrypted here with the LOCATIONS_KEY environment variable.

const { createDecipheriv } = require('node:crypto');
const jwt = require('jsonwebtoken');
const encrypted = require('./locations.enc.json');

const headers = {
  'Content-Type': 'application/json',
  'Cache-Control': 'private, no-store',
};

const reply = (statusCode, body) => ({ statusCode, headers, body: JSON.stringify(body) });

function isAuthed(event) {
  const secret = process.env.JWT_SECRET;
  const cookie = event.headers.cookie || event.headers.Cookie || '';
  const match = cookie.match(/(?:^|;\s*)havlin_session=([^;]+)/);
  if (!secret || !match) return false;
  try {
    jwt.verify(decodeURIComponent(match[1]), secret);
    return true;
  } catch {
    return false;
  }
}

let cache = null;

function decrypt() {
  if (cache) return cache;
  const key = process.env.LOCATIONS_KEY;
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) throw new Error('LOCATIONS_KEY is not set');
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), Buffer.from(encrypted.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(encrypted.tag, 'base64'));
  const json = Buffer.concat([decipher.update(Buffer.from(encrypted.data, 'base64')), decipher.final()]).toString('utf8');
  cache = JSON.parse(json);
  return cache;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return reply(405, { error: 'Method Not Allowed' });
  if (!isAuthed(event)) return reply(401, { error: 'Unauthorized' });

  try {
    return reply(200, { locations: decrypt() });
  } catch (error) {
    console.error('family-locations error:', error.message);
    return reply(500, { error: 'Locations unavailable', details: error.message });
  }
};
