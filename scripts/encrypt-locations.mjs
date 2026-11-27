#!/usr/bin/env node
// Encrypts private/family-locations.json → netlify/functions/family-locations/locations.enc.json
//
// Home addresses must never be committed in plain text (the repo is public, and
// anything bundled into the front-end can be downloaded without logging in).
// Only the encrypted file is committed; the family-locations function decrypts
// it for logged-in visitors using the LOCATIONS_KEY environment variable.
//
// Usage:   npm run encrypt-locations
// Key:     LOCATIONS_KEY in .env (64 hex chars). The same value must be set in
//          Netlify → Site configuration → Environment variables.
//
// ---------------------------------------------------------------------------
// private/family-locations.json — one object per household:
//   familyId   – id from src/data/familyData.js ('grandparents' for סבא וסבתא)
//   subParents – for a grandchild family: its exact `parents` text in familyData.js
//   city       – the list on the map page is grouped by city
//   country    – shown under the city name
//   address    – shown in the details, with a "ניווט" link to Google Maps
//   mapsQuery  – optional: what to search in Google Maps instead of the address
//   lat, lng   – pin position (households with identical lat/lng share a pin)
//   precision  – 'exact' | 'street' | 'area' | 'city' | 'country'
//
// To make a pin exact: in Google Maps, right-click the house → click the
// coordinates to copy them → paste as lat/lng and set precision to 'exact'.
// ---------------------------------------------------------------------------

import { createCipheriv, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'private/family-locations.json');
const OUT = path.join(root, 'netlify/functions/family-locations/locations.enc.json');

function readKey() {
  let key = process.env.LOCATIONS_KEY;
  const envFile = path.join(root, '.env');
  if (!key && existsSync(envFile)) {
    const line = readFileSync(envFile, 'utf8').split('\n').find((l) => l.startsWith('LOCATIONS_KEY='));
    key = line && line.slice('LOCATIONS_KEY='.length).trim();
  }
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) {
    console.error('LOCATIONS_KEY (64 hex chars) is missing — add it to .env or the environment.');
    process.exit(1);
  }
  return Buffer.from(key, 'hex');
}

if (!existsSync(SRC)) {
  console.error(`Missing ${path.relative(root, SRC)} — nothing to encrypt.`);
  process.exit(1);
}

const plaintext = readFileSync(SRC, 'utf8');
const entries = JSON.parse(plaintext); // validate before encrypting
if (!Array.isArray(entries)) throw new Error('family-locations.json must be an array');

const iv = randomBytes(12);
const cipher = createCipheriv('aes-256-gcm', readKey(), iv);
const data = Buffer.concat([cipher.update(JSON.stringify(entries), 'utf8'), cipher.final()]);

writeFileSync(
  OUT,
  `${JSON.stringify({ v: 1, alg: 'aes-256-gcm', iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') }, null, 2)}\n`
);
console.log(`Encrypted ${entries.length} households → ${path.relative(root, OUT)}`);
