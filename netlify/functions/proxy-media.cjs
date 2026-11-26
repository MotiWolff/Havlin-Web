// Streams a Dropbox file through the site (for logged-in family members only).
// Usage: /.netlify/functions/proxy-media?url=<dropbox share link>

const jwt = require('jsonwebtoken');

const MAX_BYTES = 6 * 1024 * 1024; // Netlify function response limit

const baseHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

const reply = (statusCode, body) => ({
  statusCode,
  headers: { ...baseHeaders, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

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

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: baseHeaders, body: '' };
  if (event.httpMethod !== 'GET') return reply(405, { error: 'Method not allowed' });
  if (!isAuthed(event)) return reply(401, { error: 'Unauthorized' });

  const raw = event.queryStringParameters && event.queryStringParameters.url;
  let target;
  try {
    target = new URL(raw);
  } catch {
    return reply(400, { error: 'A valid url parameter is required' });
  }

  // Only proxy Dropbox — never act as an open proxy.
  if (target.protocol !== 'https:' || !/(^|\.)dropbox\.com$/.test(target.hostname)) {
    return reply(400, { error: 'Only https Dropbox links are allowed' });
  }

  // Ask Dropbox for the raw file; keep rlkey and other share params.
  target.searchParams.delete('dl');
  target.searchParams.set('raw', '1');

  try {
    const response = await fetch(target, {
      redirect: 'follow',
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) throw new Error(`Upstream responded ${response.status}`);

    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    if (contentType.startsWith('text/html')) throw new Error('Dropbox returned a web page (link may be missing rlkey or expired)');

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > MAX_BYTES) return reply(413, { error: 'File too large to proxy' });

    return {
      statusCode: 200,
      headers: {
        ...baseHeaders,
        'Content-Type': contentType,
        'Cache-Control': 'private, max-age=86400',
      },
      body: buffer.toString('base64'),
      isBase64Encoded: true,
    };
  } catch (error) {
    console.error('proxy-media error:', error.message);
    return reply(502, { error: 'Failed to fetch media', details: error.message });
  }
};
