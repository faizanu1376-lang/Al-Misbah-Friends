import crypto from 'crypto';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { INITIAL_CLASS_DATA } from '../src/data/seedData';
import {
  ensureTursoSchema,
  getTursoTableCounts,
  isTursoConfigured,
  replaceHousingPortalInTurso,
  replaceSectionInTurso,
  saveCredentialsToTurso,
  saveSiteConfigToTurso,
  type TursoStoredCredential,
} from './turso';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const CLASS_STATE_FILE = path.resolve(ROOT_DIR, 'data', 'class-state.json');
const CREDENTIALS_FILE = path.resolve(ROOT_DIR, 'data', 'credentials.json');

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function hashSecret(value: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(value, salt, 64).toString('hex');
  return { salt, hash };
}

async function main() {
  if (!isTursoConfigured()) {
    throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN environment variables before running seedTurso.');
  }

  console.log('Connecting to Turso and ensuring schema...');
  await ensureTursoSchema();

  const overrides = readJson<Record<string, unknown>>(CLASS_STATE_FILE, {});
  const merged = {
    ...INITIAL_CLASS_DATA,
    ...overrides,
  };

  console.log('Seeding site_config...');
  await saveSiteConfigToTurso((merged.siteConfig || {}) as Record<string, unknown>);

  const sectionEntries: Array<[string, unknown]> = [
    ['coreCommittee', merged.coreCommittee],
    ['subCommittee', merged.subCommittee],
    ['students', merged.students],
    ['clubs', merged.clubs],
    ['announcements', merged.announcements],
    ['periods', merged.periods],
    ['results', merged.results],
    ['highlights', merged.highlights],
    ['outreach', merged.outreach],
    ['library', merged.library],
    ['achievements', merged.achievements],
    ['gallery', merged.gallery],
    ['housing', merged.housing || []],
  ];

  for (const [section, items] of sectionEntries) {
    const arr = Array.isArray(items) ? (items as Record<string, unknown>[]) : [];
    console.log(`Seeding ${section} (${arr.length} rows)...`);
    await replaceSectionInTurso(section, arr);
  }

  const hp = merged.housingPortal || {
    teams: [],
    students: [],
    programs: [],
    results: [],
    gallery: [],
  };
  console.log('Seeding housing_portal tables...');
  await replaceHousingPortalInTurso({
    teams: (hp.teams || []) as unknown as Record<string, unknown>[],
    students: (hp.students || []) as unknown as Record<string, unknown>[],
    programs: (hp.programs || []) as unknown as Record<string, unknown>[],
    results: (hp.results || []) as unknown as Record<string, unknown>[],
    gallery: (hp.gallery || []) as unknown as Record<string, unknown>[],
  });

  const existingCreds = readJson<TursoStoredCredential[]>(CREDENTIALS_FILE, []);
  let credsToSave: TursoStoredCredential[] = existingCreds;
  if (credsToSave.length === 0) {
    const seedList: Array<{
      id: string;
      role: TursoStoredCredential['role'];
      username: string;
      pass: string;
      clubId?: string;
      label?: string;
    }> = [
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
    credsToSave = seedList.map((c) => ({
      id: c.id,
      role: c.role,
      username: c.username,
      password: hashSecret(c.pass),
      ...(c.clubId ? { clubId: c.clubId } : {}),
      ...(c.label ? { label: c.label } : {}),
    }));
  }
  console.log(`Seeding credentials (${credsToSave.length} rows, scrypt-hashed)...`);
  await saveCredentialsToTurso(credsToSave);

  const counts = await getTursoTableCounts();
  console.log('Turso seed complete! Row counts:');
  for (const [table, count] of Object.entries(counts)) {
    console.log(`  - ${table}: ${count}`);
  }
}

main().catch((err) => {
  console.error('Turso seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
