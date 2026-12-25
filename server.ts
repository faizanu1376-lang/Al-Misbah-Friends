import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ensureTursoSchema,
  getTursoTableCounts,
  isTursoConfigured,
  loadAllOverridesFromTurso,
  loadCredentialsFromTurso,
  loadPortalUsersFromTurso,
  replaceHousingPortalInTurso,
  replaceSectionInTurso,
  saveCredentialsToTurso,
  saveSiteConfigToTurso,
  upsertPortalUserInTurso,
} from './server/turso';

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
  'housing',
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

type CredRole = 'admin' | 'club' | 'highlights' | 'outreach' | 'housing';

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

function getDefaultCredentialsSeed(): StoredCredential[] {
  const seed: Array<{ id: string; role: CredRole; username: string; pass: string; clubId?: string; label?: string }> = [
    { id: 'adm-1', role: 'admin', username: process.env.ADMIN_USER || 'admin', pass: process.env.ADMIN_PASS || 'admin143', label: 'AL-MISBAH ADMIN' },
    { id: 'cred-urdu', role: 'club', clubId: 'club-urdu', username: process.env.CLUB_URDU_USER || 'admin', pass: process.env.CLUB_URDU_PASS || 'admin143', label: 'URDU CLUB' },
    { id: 'cred-arabic', role: 'club', clubId: 'club-arabic', username: process.env.CLUB_ARABIC_USER || 'admin', pass: process.env.CLUB_ARABIC_PASS || 'admin143', label: 'ARABIC CLUB' },
    { id: 'cred-english', role: 'club', clubId: 'club-english', username: process.env.CLUB_ENGLISH_USER || 'admin', pass: process.env.CLUB_ENGLISH_PASS || 'admin143', label: 'ENGLISH CLUB' },
    { id: 'cred-art', role: 'club', clubId: 'club-art', username: process.env.CLUB_ART_USER || 'admin', pass: process.env.CLUB_ART_PASS || 'admin143', label: 'ART CLUB' },
    { id: 'cred-sport', role: 'club', clubId: 'club-sport', username: process.env.CLUB_SPORT_USER || 'admin', pass: process.env.CLUB_SPORT_PASS || 'admin143', label: 'SPORT CLUB' },
    { id: 'cred-gk', role: 'club', clubId: 'club-gk', username: process.env.CLUB_GK_USER || 'admin', pass: process.env.CLUB_GK_PASS || 'admin143', label: 'G.K CLUB' },
    { id: 'cred-finance', role: 'club', clubId: 'club-finance', username: process.env.CLUB_FINANCE_USER || 'admin', pass: process.env.CLUB_FINANCE_PASS || 'admin143', label: 'FINANCE' },
    { id: 'cred-islamic', role: 'club', clubId: 'club-islamic', username: process.env.CLUB_ISLAMIC_USER || 'admin', pass: process.env.CLUB_ISLAMIC_PASS || 'admin143', label: 'ISLAMIC CELL' },
    { id: 'cred-mts', role: 'club', clubId: 'club-mts-sci', username: process.env.CLUB_MTS_USER || 'admin', pass: process.env.CLUB_MTS_PASS || 'admin143', label: 'MTS & SCI CLUB' },
    { id: 'hl-1', role: 'highlights', username: process.env.HIGHLIGHTS_USER || 'admin', pass: process.env.HIGHLIGHTS_PASS || 'admin143', label: 'Highlights Desk' },
    { id: 'out-1', role: 'outreach', username: process.env.OUTREACH_USER || 'admin', pass: process.env.OUTREACH_PASS || 'admin143', label: 'Outreach Desk' },
    { id: 'hs-admin-1', role: 'housing', username: process.env.HOUSING_USER || 'admin', pass: process.env.HOUSING_PASS || 'admin143', label: 'Housing Admin' },
  ];

  return seed.map((item) => ({
    id: item.id,
    role: item.role,
    username: item.username,
    password: hashSecret(item.pass),
    ...(item.clubId ? { clubId: item.clubId } : {}),
    ...(item.label ? { label: item.label } : {}),
  }));
}

function bootstrapCredentials(): StoredCredential[] {
  const existing = readJsonFile<StoredCredential[]>(CREDENTIALS_FILE, []);
  if (existing.length > 0) {
    if (!existing.some((c) => c.role === 'housing')) {
      const housingCred: StoredCredential = {
        id: 'hs-admin-1',
        role: 'housing',
        username: process.env.HOUSING_USER || 'admin',
        password: hashSecret(process.env.HOUSING_PASS || 'admin143'),
        label: 'Housing Admin',
      };
      existing.push(housingCred);
      writeJsonFile(CREDENTIALS_FILE, existing);
    }
    return existing;
  }

  const hashed = getDefaultCredentialsSeed();
  writeJsonFile(CREDENTIALS_FILE, hashed);
  return hashed;
}

async function readCredentials(): Promise<StoredCredential[]> {
  if (isTursoConfigured()) {
    const dbCreds = await loadCredentialsFromTurso();
    if (dbCreds.length > 0) return dbCreds;
    const initial = bootstrapCredentials();
    await saveCredentialsToTurso(initial);
    return initial;
  }
  return bootstrapCredentials();
}

async function persistCredentials(creds: StoredCredential[]): Promise<void> {
  if (isTursoConfigured()) {
    await saveCredentialsToTurso(creds);
  }
  writeJsonFile(CREDENTIALS_FILE, creds);
}

async function readPortalUsers(): Promise<PortalUserRecord[]> {
  if (isTursoConfigured()) {
    return loadPortalUsersFromTurso();
  }
  return readJsonFile<PortalUserRecord[]>(PORTAL_USERS_FILE, []);
}

async function persistPortalUser(user: PortalUserRecord): Promise<void> {
  if (isTursoConfigured()) {
    await upsertPortalUserInTurso(user);
  }
  const users = readJsonFile<PortalUserRecord[]>(PORTAL_USERS_FILE, []);
  const idx = users.findIndex((u) => u.uid === user.uid);
  if (idx === -1) users.push(user);
  else users[idx] = user;
  writeJsonFile(PORTAL_USERS_FILE, users);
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
    if (section === 'announcements' && obj.imageUrl && !isSafeStringUrl(obj.imageUrl)) continue;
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
    if (section === 'housing' && obj.imageUrl && !isSafeStringUrl(obj.imageUrl)) continue;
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

  // Public class data overrides (Turso when configured, local JSON fallback)
  app.get('/api/data', async (_req, res) => {
    try {
      if (isTursoConfigured()) {
        const overrides = await loadAllOverridesFromTurso();
        res.json({ overrides });
        return;
      }
      const overrides = readJsonFile<Record<string, unknown>>(CLASS_STATE_FILE, {});
      res.json({ overrides });
    } catch (err) {
      console.error('Failed to load overrides:', err);
      const fallback = readJsonFile<Record<string, unknown>>(CLASS_STATE_FILE, {});
      res.json({ overrides: fallback });
    }
  });

  // Safe DB status endpoint (never returns secrets)
  app.get('/api/db/status', requireRole(['admin']), async (_req, res) => {
    try {
      if (!isTursoConfigured()) {
        res.json({ connected: false, engine: 'local-json' });
        return;
      }
      const counts = await getTursoTableCounts();
      res.json({ connected: true, engine: 'turso', tables: counts });
    } catch (err) {
      res.status(500).json({
        connected: false,
        engine: 'turso',
        error: err instanceof Error ? err.message : 'Unable to reach Turso database.',
      });
    }
  });

  // Admin site branding config (logo, hero photo, chronicle photo, hero copy)
  app.put('/api/site-config', requireRole(['admin']), async (req, res) => {
    const raw = req.body?.config;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      res.status(400).json({ error: 'Invalid site configuration.' });
      return;
    }
    const obj = raw as Record<string, unknown>;
    const pickUrl = (val: unknown): string => {
      if (typeof val !== 'string') return '';
      const trimmed = val.trim();
      if (!trimmed) return '';
      return isSafeStringUrl(trimmed) ? trimmed : '';
    };
    const pickText = (val: unknown, max: number): string =>
      typeof val === 'string' ? val.trim().slice(0, max) : '';

    const siteConfig = {
      logoUrl: pickUrl(obj.logoUrl),
      heroImageUrl: pickUrl(obj.heroImageUrl),
      chronicleImageUrl: pickUrl(obj.chronicleImageUrl),
      homeTitle: pickText(obj.homeTitle, 80),
      homeTagline: pickText(obj.homeTagline, 160),
      homeDescription: pickText(obj.homeDescription, 420),
      housingLocked: typeof obj.housingLocked === 'boolean' ? obj.housingLocked : true,
      housingMessage: pickText(obj.housingMessage, 320),
    };

    try {
      if (isTursoConfigured()) {
        await saveSiteConfigToTurso(siteConfig);
      }
      const current = readJsonFile<Record<string, unknown>>(CLASS_STATE_FILE, {});
      current.siteConfig = siteConfig;
      writeJsonFile(CLASS_STATE_FILE, current);
      res.json({ ok: true, siteConfig });
    } catch (err) {
      console.error('Failed to save site config:', err);
      res.status(500).json({ error: 'Database write failed.' });
    }
  });

  // Admin full section persistence
  app.put('/api/data/:section', requireRole(['admin']), async (req, res) => {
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
    try {
      if (isTursoConfigured()) {
        await replaceSectionInTurso(section, sanitized);
      }
      const current = readJsonFile<Record<string, unknown[]>>(CLASS_STATE_FILE, {});
      current[section] = sanitized;
      writeJsonFile(CLASS_STATE_FILE, current);
      res.json({ ok: true, count: sanitized.length });
    } catch (err) {
      console.error(`Failed to save section ${section}:`, err);
      res.status(500).json({ error: 'Database write failed.' });
    }
  });

  // Club Board scoped result persistence (only modifies their own club's results!)
  app.put('/api/club/results', requireRole(['club', 'admin']), async (req, res) => {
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
    try {
      let existingAll: Record<string, unknown>[] = [];
      if (isTursoConfigured()) {
        const dbData = await loadAllOverridesFromTurso();
        existingAll = Array.isArray(dbData.results) ? (dbData.results as Record<string, unknown>[]) : [];
      } else {
        const current = readJsonFile<Record<string, unknown[]>>(CLASS_STATE_FILE, {});
        existingAll = Array.isArray(current.results)
          ? (current.results as Record<string, unknown>[])
          : Array.isArray(req.body?.otherClubsResults)
          ? sanitizeArraySection('results', req.body.otherClubsResults) || []
          : [];
      }

      const othersOnly = existingAll.filter((r) => String(r.clubId || '') !== targetClubId);
      const taggedClubResults = sanitizedIncoming.map((r) => ({ ...r, clubId: targetClubId }));
      const merged = [...taggedClubResults, ...othersOnly];

      const dup = hasDuplicateProgramNames(merged);
      if (dup) {
        res.status(409).json({ error: `Program name "${dup}" is already used by a club. Please pick a unique program name.` });
        return;
      }

      if (isTursoConfigured()) {
        await replaceSectionInTurso('results', merged);
      }
      const current = readJsonFile<Record<string, unknown[]>>(CLASS_STATE_FILE, {});
      current.results = merged;
      writeJsonFile(CLASS_STATE_FILE, current);
      res.json({ ok: true, results: merged });
    } catch (err) {
      console.error('Failed to save club results:', err);
      res.status(500).json({ error: 'Database write failed.' });
    }
  });

  // Highlights scoped save
  app.put('/api/highlights', requireRole(['highlights', 'admin']), async (req, res) => {
    const sanitized = sanitizeArraySection('highlights', req.body?.items);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid highlights payload.' });
      return;
    }
    try {
      if (isTursoConfigured()) {
        await replaceSectionInTurso('highlights', sanitized);
      }
      const current = readJsonFile<Record<string, unknown[]>>(CLASS_STATE_FILE, {});
      current.highlights = sanitized;
      writeJsonFile(CLASS_STATE_FILE, current);
      res.json({ ok: true, count: sanitized.length });
    } catch (err) {
      console.error('Failed to save highlights:', err);
      res.status(500).json({ error: 'Database write failed.' });
    }
  });

  // Outreach scoped save
  app.put('/api/outreach', requireRole(['outreach', 'admin']), async (req, res) => {
    const sanitized = sanitizeArraySection('outreach', req.body?.items);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid outreach payload.' });
      return;
    }
    try {
      if (isTursoConfigured()) {
        await replaceSectionInTurso('outreach', sanitized);
      }
      const current = readJsonFile<Record<string, unknown[]>>(CLASS_STATE_FILE, {});
      current.outreach = sanitized;
      writeJsonFile(CLASS_STATE_FILE, current);
      res.json({ ok: true, count: sanitized.length });
    } catch (err) {
      console.error('Failed to save outreach:', err);
      res.status(500).json({ error: 'Database write failed.' });
    }
  });

  // Housing Portal scoped save (housing admin or main admin)
  app.put('/api/housing', requireRole(['housing', 'admin']), async (req, res) => {
    const raw = req.body?.housingPortal;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      res.status(400).json({ error: 'Invalid housing portal payload.' });
      return;
    }
    const obj = raw as Record<string, unknown>;
    const sanitizeList = (list: unknown, urlFields: string[]): Record<string, unknown>[] => {
      if (!Array.isArray(list) || list.length > 600) return [];
      const out: Record<string, unknown>[] = [];
      for (const item of list) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        const rec = item as Record<string, unknown>;
        if (typeof rec.id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(rec.id)) continue;
        let safe = true;
        for (const f of urlFields) {
          if (rec[f] && !isSafeStringUrl(rec[f])) {
            safe = false;
            break;
          }
        }
        if (safe) out.push(rec);
      }
      return out;
    };

    const housingPortal = {
      teams: sanitizeList(obj.teams, ['photoUrl']).slice(0, 10),
      students: sanitizeList(obj.students, ['avatarUrl']),
      programs: sanitizeList(obj.programs, ['imageUrl']),
      results: sanitizeList(obj.results, ['posterUrl']),
      gallery: sanitizeList(obj.gallery, ['imageUrl']),
    };

    try {
      if (isTursoConfigured()) {
        await replaceHousingPortalInTurso(housingPortal);
      }
      const current = readJsonFile<Record<string, unknown>>(CLASS_STATE_FILE, {});
      current.housingPortal = housingPortal;
      writeJsonFile(CLASS_STATE_FILE, current);
      res.json({ ok: true, housingPortal });
    } catch (err) {
      console.error('Failed to save housing portal:', err);
      res.status(500).json({ error: 'Database write failed.' });
    }
  });

  // Authenticated media uploads (admin, club posters, highlights posters, outreach images, housing assets)
  app.post('/api/upload', requireRole(['admin', 'club', 'highlights', 'outreach', 'housing']), handleBase64Upload);

  // Unified Role Login (admin / club / highlights / outreach / housing)
  app.post('/api/role/login', async (req, res) => {
    const role = typeof req.body?.role === 'string' ? (req.body.role as CredRole) : null;
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const clubId = typeof req.body?.clubId === 'string' ? req.body.clubId.trim() : '';
    if (!role || !['admin', 'club', 'highlights', 'outreach', 'housing'].includes(role) || !username || !password) {
      res.status(400).json({ error: 'Select a portal role and enter username and password.' });
      return;
    }

    const creds = await readCredentials();
    const matched = creds.find(
      (c) =>
        c.role === role &&
        (role !== 'club' || !clubId || c.clubId === clubId) &&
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
  app.get('/api/admin/credentials', requireRole(['admin']), async (_req, res) => {
    const creds = await readCredentials();
    res.json({ credentials: getPublicCreds(creds) });
  });

  app.post('/api/admin/credentials', requireRole(['admin']), async (req, res) => {
    const role = typeof req.body?.role === 'string' ? (req.body.role as CredRole) : null;
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const clubId = typeof req.body?.clubId === 'string' ? req.body.clubId.trim() : undefined;
    const label = typeof req.body?.label === 'string' ? req.body.label.trim().slice(0, 80) : undefined;

    if (!role || !['admin', 'club', 'highlights', 'outreach', 'housing'].includes(role) || username.length < 2 || password.length < 4) {
      res.status(400).json({ error: 'Provide role, username (2+ chars), and password (4+ chars).' });
      return;
    }

    const creds = await readCredentials();
    const dup = creds.find(
      (c) =>
        c.role === role &&
        (role !== 'club' || c.clubId === clubId) &&
        c.username.toLowerCase() === username.toLowerCase()
    );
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
    await persistCredentials(creds);
    res.json({ credentials: getPublicCreds(creds), created: getPublicCreds([created])[0] });
  });

  app.put('/api/admin/credentials/:id', requireRole(['admin']), async (req, res) => {
    const creds = await readCredentials();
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
    await persistCredentials(creds);
    res.json({ credentials: getPublicCreds(creds) });
  });

  app.delete('/api/admin/credentials/:id', requireRole(['admin']), async (req, res) => {
    const creds = await readCredentials();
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
    await persistCredentials(next);
    res.json({ credentials: getPublicCreds(next) });
  });

  // Club self-service: change ONLY own username & password
  app.put('/api/club/credentials', requireRole(['club']), async (req, res) => {
    const claims = (req as express.Request & { authClaims?: Record<string, unknown> }).authClaims!;
    const credId = String(claims.credId || '');
    const creds = await readCredentials();
    const idx = creds.findIndex((c) => c.id === credId && c.role === 'club');
    if (idx === -1) {
      res.status(404).json({ error: 'Club account not found.' });
      return;
    }
    const nextUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const nextPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    if (nextUsername && nextUsername.length >= 2) {
      creds[idx].username = nextUsername.slice(0, 60);
    }
    if (nextPassword) {
      if (nextPassword.length < 4) {
        res.status(400).json({ error: 'New password must be at least 4 characters.' });
        return;
      }
      creds[idx].password = hashSecret(nextPassword);
    }
    await persistCredentials(creds);
    res.json({ ok: true, username: creds[idx].username });
  });

  // Student Portal Auth
  app.post('/api/auth/register', async (req, res) => {
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const adNo = typeof req.body?.adNo === 'string' ? req.body.adNo.trim().toUpperCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (displayName.length < 2 || (!email && !adNo) || password.length < 6) {
      res.status(400).json({ error: 'Provide your name, email or Ad. No., and a password (6+ chars).' });
      return;
    }
    const users = await readPortalUsers();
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
    await persistPortalUser(newUser);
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

  app.post('/api/auth/login', async (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!identifier || !password) {
      res.status(400).json({ error: 'Enter your Ad. No./Email and password.' });
      return;
    }
    const users = await readPortalUsers();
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

  app.put('/api/auth/profile', async (req, res) => {
    const claims = verifyToken(getBearerToken(req));
    if (!claims || claims.role !== 'user' || typeof claims.uid !== 'string') {
      res.status(401).json({ error: 'Sign in required.' });
      return;
    }
    const users = await readPortalUsers();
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
    await persistPortalUser(u);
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

  app.put('/api/auth/password', async (req, res) => {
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
    const users = await readPortalUsers();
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
    await persistPortalUser(users[idx]);
    res.json({ ok: true });
  });

  if (isTursoConfigured()) {
    await ensureTursoSchema().catch((err) => {
      console.error('Turso schema initialization warning:', err instanceof Error ? err.message : err);
    });
    console.log('Turso database connected.');
  } else {
    console.log('Turso env vars not set; using local JSON store until configured in Secrets.');
  }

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
