import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const CLASS_STATE_FILE = path.resolve(DATA_DIR, 'class-state.json');
const CREDENTIALS_FILE = path.resolve(DATA_DIR, 'credentials.json');
const PORTAL_USERS_FILE = path.resolve(DATA_DIR, 'portal-users.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const ALLOWED_SECTIONS = new Set([
  'coreCommittee',
  'subCommittee',
  'students',
  'clubs',
  'announcements',
  'periods',
  'results',
  'highlights',
  'outreach',
  'library',
  'achievements',
  'gallery',
]);

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

type CredRole = 'admin' | 'club' | 'highlights' | 'outreach';

interface ScryptHashRecord {
  salt: string;
  hash: string;
}

interface StoredCredential {
  id: string;
  role: CredRole;
  username: string;
  password: ScryptHashRecord;
  clubId?: string;
  label?: string;
}

interface PortalUserRecord {
  uid: string;
  displayName: string;
  email: string;
  adNo: string;
  about: string;
  notifyAnnouncements: boolean;
  notifyResults: boolean;
  password: ScryptHashRecord;
  createdAt: string;
}

function hashSecret(value: string): ScryptHashRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(value, salt, 64).toString('hex');
  return { salt, hash };
}

function verifySecret(value: string, record: ScryptHashRecord): boolean {
  const derived = crypto.scryptSync(value, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(payload: Record<string, unknown>): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string | undefined): Record<string, unknown> | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Record<string, unknown>;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getBearerToken(req: express.Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath: string, data: unknown): void {
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function bootstrapCredentials(): StoredCredential[] {
  const existing = readJsonFile<StoredCredential[]>(CREDENTIALS_FILE, []);
  if (existing.length > 0) return existing;

  // One-time server-side scrypt bootstrap from optional env config or initial requested accounts.
  // Plaintext values are never stored or returned to any client response.
  const seed: Array<{ id: string; role: CredRole; username: string; pass: string; clubId?: string; label?: string }> = [
    { id: 'adm-1', role: 'admin', username: process.env.ADMIN_USER || 'admin', pass: process.env.ADMIN_PASS || 'admin143', label: 'AL-MISBAH ADMIN' },
    { id: 'cred-urdu', role: 'club', clubId: 'club-urdu', username: process.env.CLUB_URDU_USER || 'urdu_club', pass: process.env.CLUB_URDU_PASS || 'urdu2026', label: 'URDU CLUB' },
    { id: 'cred-arabic', role: 'club', clubId: 'club-arabic', username: process.env.CLUB_ARABIC_USER || 'arabic_club', pass: process.env.CLUB_ARABIC_PASS || 'arabic2026', label: 'ARABIC CLUB' },
    { id: 'cred-english', role: 'club', clubId: 'club-english', username: process.env.CLUB_ENGLISH_USER || 'english_club', pass: process.env.CLUB_ENGLISH_PASS || 'english2026', label: 'ENGLISH CLUB' },
    { id: 'cred-art', role: 'club', clubId: 'club-art', username: process.env.CLUB_ART_USER || 'art_club', pass: process.env.CLUB_ART_PASS || 'art2026', label: 'ART CLUB' },
    { id: 'cred-sport', role: 'club', clubId: 'club-sport', username: process.env.CLUB_SPORT_USER || 'sport_club', pass: process.env.CLUB_SPORT_PASS || 'sport2026', label: 'SPORT CLUB' },
    { id: 'cred-gk', role: 'club', clubId: 'club-gk', username: process.env.CLUB_GK_USER || 'gk_club', pass: process.env.CLUB_GK_PASS || 'gk2026', label: 'G.K CLUB' },
    { id: 'cred-finance', role: 'club', clubId: 'club-finance', username: process.env.CLUB_FINANCE_USER || 'finance_club', pass: process.env.CLUB_FINANCE_PASS || 'finance2026', label: 'FINANCE' },
    { id: 'cred-islamic', role: 'club', clubId: 'club-islamic', username: process.env.CLUB_ISLAMIC_USER || 'islamic_cell', pass: process.env.CLUB_ISLAMIC_PASS || 'islamic2026', label: 'ISLAMIC CELL' },
    { id: 'cred-mts', role: 'club', clubId: 'club-mts-sci', username: process.env.CLUB_MTS_USER || 'mts_sci_club', pass: process.env.CLUB_MTS_PASS || 'mts2026', label: 'MTS & SCI CLUB' },
    { id: 'hl-1', role: 'highlights', username: process.env.HIGHLIGHTS_USER || 'highlights_desk', pass: process.env.HIGHLIGHTS_PASS || 'hl2026', label: 'Highlights Desk' },
    { id: 'out-1', role: 'outreach', username: process.env.OUTREACH_USER || 'outreach_desk', pass: process.env.OUTREACH_PASS || 'out2026', label: 'Outreach Desk' },
  ];

  const hashed: StoredCredential[] = seed.map((item) => ({
    id: item.id,
    role: item.role,
    username: item.username,
    password: hashSecret(item.pass),
    ...(item.clubId ? { clubId: item.clubId } : {}),
    ...(item.label ? { label: item.label } : {}),
  }));

  writeJsonFile(CREDENTIALS_FILE, hashed);
  return hashed;
}

bootstrapCredentials();

function getPublicCreds(creds: StoredCredential[]) {
  return creds.map((c) => ({
    id: c.id,
    role: c.role,
    username: c.username,
    ...(c.clubId ? { clubId: c.clubId } : {}),
    ...(c.label ? { label: c.label } : {}),
  }));
}

function requireRole(allowed: CredRole[]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction): void => {
    const claims = verifyToken(getBearerToken(req));
    if (!claims || typeof claims.role !== 'string' || !allowed.includes(claims.role as CredRole)) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    (req as express.Request & { authClaims?: Record<string, unknown> }).authClaims = claims;
    next();
  };
}

function isSafeStringUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeArraySection(section: string, items: unknown): Record<string, unknown>[] | null {
  if (!Array.isArray(items) || items.length > 600) return null;
  const out: Record<string, unknown>[] = [];
  for (const raw of items) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const obj = raw as Record<string, unknown>;
    if (typeof obj.id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(obj.id)) continue;
    if (section === 'gallery' && !isSafeStringUrl(obj.mediaUrl)) continue;
    if (section === 'achievements' && !isSafeStringUrl(obj.imageUrl)) continue;
    if (section === 'highlights' && obj.posterUrl && !isSafeStringUrl(obj.posterUrl)) continue;
    if (section === 'outreach' && (obj.linkUrl && !isSafeStringUrl(obj.linkUrl))) continue;
    if (section === 'outreach' && (obj.imageUrl && !isSafeStringUrl(obj.imageUrl))) continue;
    if (section === 'results' && obj.posterUrl && !isSafeStringUrl(obj.posterUrl)) continue;
    if ((section === 'coreCommittee' || section === 'subCommittee' || section === 'students') && obj.avatarUrl && !isSafeStringUrl(obj.avatarUrl)) {
      continue;
    }
    if (section === 'clubs') {
      if (obj.chairmanAvatar && !isSafeStringUrl(obj.chairmanAvatar)) continue;
      if (obj.convenerAvatar && !isSafeStringUrl(obj.convenerAvatar)) continue;
    }
    if (section === 'library' && obj.downloadUrl && !isSafeStringUrl(obj.downloadUrl)) continue;
    out.push(obj);
  }
  return out;
}

function handleBase64Upload(req: express.Request, res: express.Response): void {
  const { dataUrl } = req.body as { dataUrl?: unknown };
  if (typeof dataUrl !== 'string') {
    res.status(400).json({ error: 'Missing file payload.' });
    return;
  }
  const match = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Invalid file format.' });
    return;
  }
  const mimeType = match[1].toLowerCase();
  const ext = ALLOWED_MIME_EXTENSIONS[mimeType];
  if (!ext) {
    res.status(400).json({ error: 'Unsupported format. Upload JPG, PNG, WebP, GIF, MP4, or WebM.' });
    return;
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 15 * 1024 * 1024) {
    res.status(400).json({ error: 'File size must be up to 15 MB.' });
    return;
  }
  const filename = `${crypto.randomUUID()}${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }
  fs.writeFileSync(resolved, buffer);
  res.json({
    url: `/uploads/${filename}`,
    mediaType: mimeType.startsWith('video/') ? 'video' : 'photo',
  });
}

function hasDuplicateProgramNames(items: Record<string, unknown>[]): string | null {
  const seen = new Set<string>();
  for (const item of items) {
    const raw = typeof item.programName === 'string' ? item.programName.trim().toLowerCase() : '';
    if (!raw) continue;
    if (seen.has(raw)) return String(item.programName);
    seen.add(raw);
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '20mb' }));

  // Static safe upload serving
  app.get('/uploads/:filename', (req, res) => {
    const rawName = req.params.filename;
    if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp|gif|mp4|webm)$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.sendFile(resolved);
  });

  // Public class data overrides
  app.get('/api/data', (_req, res) => {
    const overrides = readJsonFile<Record<string, unknown[]>>(CLASS_STATE_FILE, {});
    res.json({ overrides });
  });

  // Admin full section persistence
  app.put('/api/data/:section', requireRole(['admin']), (req, res) => {
    const { section } = req.params;
    if (!ALLOWED_SECTIONS.has(section)) {
      res.status(400).json({ error: 'Invalid data section.' });
      return;
    }
    const sanitized = sanitizeArraySection(section, req.body?.items);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid items payload.' });
      return;
    }
    if (section === 'results') {
      const dup = hasDuplicateProgramNames(sanitized);
      if (dup) {
        res.status(409).json({ error: `Program name "${dup}" already exists. Program names must be unique across all clubs.` });
        return;
      }
    }
    const current = readJsonFile<Record<string, unknown[]>>(CLASS_STATE_FILE, {});
    current[section] = sanitized;
    writeJsonFile(CLASS_STATE_FILE, current);
    res.json({ ok: true, count: sanitized.length });
  });

  // Club Board scoped result persistence (only modifies their own club's results!)
  app.put('/api/club/results', requireRole(['club', 'admin']), (req, res) => {
    const claims = (req as express.Request & { authClaims?: Record<string, unknown> }).authClaims!;
    const targetClubId = claims.role === 'admin' ? String(req.body?.clubId || '') : String(claims.clubId || '');
    if (!targetClubId) {
      res.status(400).json({ error: 'Club identity missing.' });
      return;
    }
    const sanitizedIncoming = sanitizeArraySection('results', req.body?.clubResults);
    if (!sanitizedIncoming) {
      res.status(400).json({ error: 'Invalid results list.' });
      return;
    }
    const current = readJsonFile<Record<string, unknown[]>>(CLASS_STATE_FILE, {});
    const existingAll = Array.isArray(current.results)
      ? (current.results as Record<string, unknown>[])
      : Array.isArray(req.body?.otherClubsResults)
      ? sanitizeArraySection('results', req.body.otherClubsResults) || []
      : [];

    const othersOnly = existingAll.filter((r) => String(r.clubId || '') !== targetClubId);
    const taggedClubResults = sanitizedIncoming.map((r) => ({ ...r, clubId: targetClubId }));
    const merged = [...taggedClubResults, ...othersOnly];

    const dup = hasDuplicateProgramNames(merged);
    if (dup) {
      res.status(409).json({ error: `Program name "${dup}" is already used by a club. Please pick a unique program name.` });
      return;
    }

    current.results = merged;
    writeJsonFile(CLASS_STATE_FILE, current);
    res.json({ ok: true, results: merged });
  });

  // Highlights scoped save
  app.put('/api/highlights', requireRole(['highlights', 'admin']), (req, res) => {
    const sanitized = sanitizeArraySection('highlights', req.body?.items);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid highlights payload.' });
      return;
    }
    const current = readJsonFile<Record<string, unknown[]>>(CLASS_STATE_FILE, {});
    current.highlights = sanitized;
    writeJsonFile(CLASS_STATE_FILE, current);
    res.json({ ok: true, count: sanitized.length });
  });

  // Outreach scoped save
  app.put('/api/outreach', requireRole(['outreach', 'admin']), (req, res) => {
    const sanitized = sanitizeArraySection('outreach', req.body?.items);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid outreach payload.' });
      return;
    }
    const current = readJsonFile<Record<string, unknown[]>>(CLASS_STATE_FILE, {});
    current.outreach = sanitized;
    writeJsonFile(CLASS_STATE_FILE, current);
    res.json({ ok: true, count: sanitized.length });
  });

  // Authenticated media uploads (admin, club posters, highlights posters, outreach images)
  app.post('/api/upload', requireRole(['admin', 'club', 'highlights', 'outreach']), handleBase64Upload);

  // Unified Role Login (admin / club / highlights / outreach)
  app.post('/api/role/login', (req, res) => {
    const role = typeof req.body?.role === 'string' ? (req.body.role as CredRole) : null;
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!role || !['admin', 'club', 'highlights', 'outreach'].includes(role) || !username || !password) {
      res.status(400).json({ error: 'Select a portal role and enter username and password.' });
      return;
    }

    const creds = bootstrapCredentials();
    const matched = creds.find(
      (c) =>
        c.role === role &&
        c.username.trim().toLowerCase() === username.toLowerCase() &&
        verifySecret(password, c.password)
    );

    if (!matched) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    const token = signToken({
      role: matched.role,
      credId: matched.id,
      username: matched.username,
      clubId: matched.clubId,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    res.json({
      token,
      role: matched.role,
      username: matched.username,
      credId: matched.id,
      clubId: matched.clubId || null,
      label: matched.label || matched.username,
    });
  });

  // Backward-compatible admin status/login endpoints
  app.get('/api/admin/status', (_req, res) => {
    res.json({ configured: true, mode: 'multi', usernameHint: '' });
  });

  // Admin Credentials Management (NEVER returns passwords!)
  app.get('/api/admin/credentials', requireRole(['admin']), (_req, res) => {
    const creds = bootstrapCredentials();
    res.json({ credentials: getPublicCreds(creds) });
  });

  app.post('/api/admin/credentials', requireRole(['admin']), (req, res) => {
    const role = typeof req.body?.role === 'string' ? (req.body.role as CredRole) : null;
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const clubId = typeof req.body?.clubId === 'string' ? req.body.clubId.trim() : undefined;
    const label = typeof req.body?.label === 'string' ? req.body.label.trim().slice(0, 80) : undefined;

    if (!role || !['admin', 'club', 'highlights', 'outreach'].includes(role) || username.length < 2 || password.length < 4) {
      res.status(400).json({ error: 'Provide role, username (2+ chars), and password (4+ chars).' });
      return;
    }

    const creds = bootstrapCredentials();
    const dup = creds.find((c) => c.role === role && c.username.toLowerCase() === username.toLowerCase());
    if (dup) {
      res.status(409).json({ error: 'A credential with that username already exists for this role.' });
      return;
    }

    const created: StoredCredential = {
      id: `cred-${crypto.randomUUID()}`,
      role,
      username: username.slice(0, 60),
      password: hashSecret(password),
      ...(clubId ? { clubId } : {}),
      ...(label ? { label } : {}),
    };
    creds.push(created);
    writeJsonFile(CREDENTIALS_FILE, creds);
    res.json({ credentials: getPublicCreds(creds), created: getPublicCreds([created])[0] });
  });

  app.put('/api/admin/credentials/:id', requireRole(['admin']), (req, res) => {
    const creds = bootstrapCredentials();
    const idx = creds.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Credential not found.' });
      return;
    }
    const target = creds[idx];
    if (typeof req.body?.username === 'string' && req.body.username.trim().length >= 2) {
      target.username = req.body.username.trim().slice(0, 60);
    }
    if (typeof req.body?.password === 'string' && req.body.password.length >= 4) {
      target.password = hashSecret(req.body.password);
    }
    if (typeof req.body?.label === 'string') {
      target.label = req.body.label.trim().slice(0, 80);
    }
    creds[idx] = target;
    writeJsonFile(CREDENTIALS_FILE, creds);
    res.json({ credentials: getPublicCreds(creds) });
  });

  app.delete('/api/admin/credentials/:id', requireRole(['admin']), (req, res) => {
    const creds = bootstrapCredentials();
    const target = creds.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Credential not found.' });
      return;
    }
    if (target.role === 'admin' && creds.filter((c) => c.role === 'admin').length <= 1) {
      res.status(400).json({ error: 'At least one admin credential must remain.' });
      return;
    }
    const next = creds.filter((c) => c.id !== req.params.id);
    writeJsonFile(CREDENTIALS_FILE, next);
    res.json({ credentials: getPublicCreds(next) });
  });

  // Club self-service: change ONLY own username & password
  app.put('/api/club/credentials', requireRole(['club']), (req, res) => {
    const claims = (req as express.Request & { authClaims?: Record<string, unknown> }).authClaims!;
    const credId = String(claims.credId || '');
    const creds = bootstrapCredentials();
    const idx = creds.findIndex((c) => c.id === credId && c.role === 'club');
    if (idx === -1) {
      res.status(404).json({ error: 'Club account not found.' });
      return;
    }
    const nextUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const nextPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    if (nextUsername && nextUsername.length >= 2) {
      const conflict = creds.find(
        (c) => c.role === 'club' && c.id !== credId && c.username.toLowerCase() === nextUsername.toLowerCase()
      );
      if (conflict) {
        res.status(409).json({ error: 'That username is already in use by another club.' });
        return;
      }
      creds[idx].username = nextUsername.slice(0, 60);
    }
    if (nextPassword) {
      if (nextPassword.length < 4) {
        res.status(400).json({ error: 'New password must be at least 4 characters.' });
        return;
      }
      creds[idx].password = hashSecret(nextPassword);
    }
    writeJsonFile(CREDENTIALS_FILE, creds);
    res.json({ ok: true, username: creds[idx].username });
  });

  // Student Portal Auth
  app.post('/api/auth/register', (req, res) => {
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const adNo = typeof req.body?.adNo === 'string' ? req.body.adNo.trim().toUpperCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (displayName.length < 2 || (!email && !adNo) || password.length < 6) {
      res.status(400).json({ error: 'Provide your name, email or Ad. No., and a password (6+ chars).' });
      return;
    }
    const users = readJsonFile<PortalUserRecord[]>(PORTAL_USERS_FILE, []);
    const duplicate = users.find((u) => (email && u.email === email) || (adNo && u.adNo.toUpperCase() === adNo));
    if (duplicate) {
      res.status(409).json({ error: 'An account with this email or admission number already exists.' });
      return;
    }
    const newUser: PortalUserRecord = {
      uid: `portal-${crypto.randomUUID()}`,
      displayName: displayName.slice(0, 120),
      email: email.slice(0, 180),
      adNo: adNo.slice(0, 40),
      about: '',
      notifyAnnouncements: true,
      notifyResults: true,
      password: hashSecret(password),
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    writeJsonFile(PORTAL_USERS_FILE, users);
    const token = signToken({ role: 'user', uid: newUser.uid, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
    res.json({
      token,
      user: {
        uid: newUser.uid,
        displayName: newUser.displayName,
        email: newUser.email,
        adNo: newUser.adNo,
        about: newUser.about,
        notifyAnnouncements: newUser.notifyAnnouncements,
        notifyResults: newUser.notifyResults,
        authSource: 'portal',
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!identifier || !password) {
      res.status(400).json({ error: 'Enter your Ad. No./Email and password.' });
      return;
    }
    const users = readJsonFile<PortalUserRecord[]>(PORTAL_USERS_FILE, []);
    const found = users.find((u) => u.email.toLowerCase() === identifier || u.adNo.toLowerCase() === identifier);
    if (!found || !verifySecret(password, found.password)) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }
    const token = signToken({ role: 'user', uid: found.uid, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
    res.json({
      token,
      user: {
        uid: found.uid,
        displayName: found.displayName,
        email: found.email,
        adNo: found.adNo,
        about: found.about,
        notifyAnnouncements: found.notifyAnnouncements,
        notifyResults: found.notifyResults,
        authSource: 'portal',
      },
    });
  });

  app.put('/api/auth/profile', (req, res) => {
    const claims = verifyToken(getBearerToken(req));
    if (!claims || claims.role !== 'user' || typeof claims.uid !== 'string') {
      res.status(401).json({ error: 'Sign in required.' });
      return;
    }
    const users = readJsonFile<PortalUserRecord[]>(PORTAL_USERS_FILE, []);
    const idx = users.findIndex((u) => u.uid === claims.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const u = users[idx];
    if (typeof req.body?.displayName === 'string' && req.body.displayName.trim()) {
      u.displayName = req.body.displayName.trim().slice(0, 120);
    }
    if (typeof req.body?.adNo === 'string') u.adNo = req.body.adNo.trim().slice(0, 40);
    if (typeof req.body?.about === 'string') u.about = req.body.about.trim().slice(0, 600);
    if (typeof req.body?.notifyAnnouncements === 'boolean') u.notifyAnnouncements = req.body.notifyAnnouncements;
    if (typeof req.body?.notifyResults === 'boolean') u.notifyResults = req.body.notifyResults;
    users[idx] = u;
    writeJsonFile(PORTAL_USERS_FILE, users);
    res.json({
      user: {
        uid: u.uid,
        displayName: u.displayName,
        email: u.email,
        adNo: u.adNo,
        about: u.about,
        notifyAnnouncements: u.notifyAnnouncements,
        notifyResults: u.notifyResults,
        authSource: 'portal',
      },
    });
  });

  app.put('/api/auth/password', (req, res) => {
    const claims = verifyToken(getBearerToken(req));
    if (!claims || claims.role !== 'user' || typeof claims.uid !== 'string') {
      res.status(401).json({ error: 'Sign in required.' });
      return;
    }
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    const users = readJsonFile<PortalUserRecord[]>(PORTAL_USERS_FILE, []);
    const idx = users.findIndex((u) => u.uid === claims.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    if (!verifySecret(currentPassword, users[idx].password)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    users[idx].password = hashSecret(newPassword);
    writeJsonFile(PORTAL_USERS_FILE, users);
    res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname);
    const srcAssetsDist = path.resolve(distPath, 'src/assets');
    if (fs.existsSync(srcAssetsDist)) {
      app.use('/src/assets', express.static(srcAssetsDist));
    }
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`AL-Misbah Friends server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
