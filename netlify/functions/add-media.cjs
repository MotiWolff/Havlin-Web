// Appends a gallery item to src/data/galleryData.json in the GitHub repo.
// Netlify rebuilds the site on the resulting commit.

const jwt = require('jsonwebtoken');

const REPO = 'MotiWolff/Havlin-Web';
const FILE = 'src/data/galleryData.json';
const API = `https://api.github.com/repos/${REPO}/contents/${FILE}`;
const CATEGORIES = new Set(['family-events', 'family-videos', 'historical', 'weddings', 'misc']);
const TYPES = new Set(['image', 'video']);

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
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

function isAllowedUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && /(^|\.)dropbox(usercontent)?\.com$/.test(u.hostname);
  } catch {
    return false;
  }
}

const github = (init = {}) =>
  fetch(API, {
    ...init,
    headers: {
      Authorization: `token ${process.env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
      'User-Agent': 'havlin-family-site',
    },
  });

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method Not Allowed' });
  if (!isAuthed(event)) return reply(401, { error: 'Unauthorized' });

  let data;
  try {
    data = JSON.parse(event.body || '{}');
  } catch {
    return reply(400, { error: 'Bad request', details: 'Invalid JSON' });
  }

  const title = typeof data.title === 'string' ? data.title.trim().slice(0, 200) : '';
  const description = typeof data.description === 'string' ? data.description.trim().slice(0, 500) : '';
  if (!title || !CATEGORIES.has(data.category) || !TYPES.has(data.type) || !isAllowedUrl(data.url)) {
    return reply(400, { error: 'Bad request', details: 'Missing or invalid fields (Dropbox https link required)' });
  }
  if (!process.env.GITHUB_TOKEN) return reply(500, { error: 'GITHUB_TOKEN is not set' });

  try {
    const current = await github();
    if (!current.ok) throw new Error(`GitHub read failed (${current.status})`);
    const fileData = await current.json();

    const galleryData = JSON.parse(Buffer.from(fileData.content, 'base64').toString('utf8'));
    if (!Array.isArray(galleryData[data.category])) galleryData[data.category] = [];
    galleryData[data.category].push({ type: data.type, url: data.url, title, description });

    const update = await github({
      method: 'PUT',
      body: JSON.stringify({
        message: `Gallery: add "${title}"`,
        content: Buffer.from(`${JSON.stringify(galleryData, null, 2)}\n`, 'utf8').toString('base64'),
        sha: fileData.sha,
      }),
    });
    if (!update.ok) throw new Error(`GitHub update failed (${update.status})`);

    return reply(200, { success: true });
  } catch (error) {
    console.error('add-media error:', error.message);
    return reply(500, { error: 'Failed to add media', details: error.message });
  }
};
