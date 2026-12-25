import { createClient, type Client, type InStatement, type InValue } from '@libsql/client';

let cachedClient: Client | null = null;
let schemaReady = false;

export function isTursoConfigured(): boolean {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const token = process.env.TURSO_AUTH_TOKEN?.trim();
  return Boolean(url && token);
}

export function getTursoClient(): Client | null {
  if (!isTursoConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient({
      url: process.env.TURSO_DATABASE_URL!.trim(),
      authToken: process.env.TURSO_AUTH_TOKEN!.trim(),
    });
  }
  return cachedClient;
}

const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS site_config (
    id TEXT PRIMARY KEY,
    logo_url TEXT DEFAULT '',
    hero_image_url TEXT DEFAULT '',
    chronicle_image_url TEXT DEFAULT '',
    home_title TEXT DEFAULT '',
    home_tagline TEXT DEFAULT '',
    home_description TEXT DEFAULT '',
    housing_locked INTEGER DEFAULT 1,
    housing_message TEXT DEFAULT '',
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS members (
    id TEXT PRIMARY KEY,
    tier TEXT NOT NULL,
    name TEXT NOT NULL,
    ad_no TEXT DEFAULT '',
    role TEXT DEFAULT '',
    about TEXT DEFAULT '',
    address TEXT DEFAULT '',
    expertise TEXT DEFAULT '',
    avatar_url TEXT DEFAULT '',
    email TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS clubs (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT DEFAULT '',
    tagline TEXT DEFAULT '',
    description TEXT DEFAULT '',
    chairman_name TEXT DEFAULT '',
    chairman_ad_no TEXT DEFAULT '',
    chairman_avatar TEXT DEFAULT '',
    convener_name TEXT DEFAULT '',
    convener_ad_no TEXT DEFAULT '',
    convener_avatar TEXT DEFAULT '',
    points INTEGER DEFAULT 0,
    accent_color TEXT DEFAULT '#0F5132',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    club_id TEXT DEFAULT '',
    date TEXT DEFAULT '',
    venue TEXT DEFAULT '',
    description TEXT DEFAULT '',
    category TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS result_periods (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    start_date TEXT DEFAULT '',
    end_date TEXT DEFAULT '',
    kind TEXT DEFAULT 'active',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS competition_results (
    id TEXT PRIMARY KEY,
    program_name TEXT NOT NULL,
    club_id TEXT DEFAULT '',
    date TEXT DEFAULT '',
    period_id TEXT DEFAULT '',
    conducted_by TEXT DEFAULT '',
    poster_url TEXT DEFAULT '',
    entries_json TEXT DEFAULT '[]',
    first_place_name TEXT DEFAULT '',
    first_place_ad_no TEXT DEFAULT '',
    second_place_name TEXT DEFAULT '',
    second_place_ad_no TEXT DEFAULT '',
    third_place_name TEXT DEFAULT '',
    third_place_ad_no TEXT DEFAULT '',
    points_first INTEGER DEFAULT 50,
    points_second INTEGER DEFAULT 30,
    points_third INTEGER DEFAULT 15,
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS highlights (
    id TEXT PRIMARY KEY,
    program_name TEXT NOT NULL,
    student_name TEXT DEFAULT '',
    date TEXT DEFAULT '',
    prize TEXT DEFAULT '',
    points INTEGER DEFAULT 0,
    poster_url TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS outreach (
    id TEXT PRIMARY KEY,
    student_name TEXT NOT NULL,
    date TEXT DEFAULT '',
    topic TEXT DEFAULT '',
    platform TEXT DEFAULT '',
    work_type TEXT DEFAULT '',
    points INTEGER DEFAULT 10,
    link_url TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS library_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    author TEXT DEFAULT '',
    category TEXT DEFAULT 'Books',
    summary TEXT DEFAULT '',
    year TEXT DEFAULT '',
    download_url TEXT DEFAULT '',
    content_preview TEXT DEFAULT '',
    content TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS achievements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    date TEXT DEFAULT '',
    award_type TEXT DEFAULT '',
    description TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS gallery_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    caption TEXT DEFAULT '',
    media_type TEXT DEFAULT 'photo',
    media_url TEXT DEFAULT '',
    date TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS housing_entries (
    id TEXT PRIMARY KEY,
    unit_name TEXT NOT NULL,
    resident_name TEXT DEFAULT '',
    role_or_note TEXT DEFAULT '',
    contact TEXT DEFAULT '',
    description TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS housing_teams (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    tagline TEXT DEFAULT '',
    photo_url TEXT DEFAULT '',
    accent_color TEXT DEFAULT '#0F5132',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS housing_students (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    chest_no TEXT DEFAULT '',
    team_id TEXT DEFAULT '',
    avatar_url TEXT DEFAULT '',
    bio TEXT DEFAULT '',
    skills TEXT DEFAULT '',
    room TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS housing_programs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    date TEXT DEFAULT '',
    venue TEXT DEFAULT '',
    category TEXT DEFAULT '',
    description TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    is_announcement INTEGER DEFAULT 1,
    team_id TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS housing_results (
    id TEXT PRIMARY KEY,
    program_name TEXT NOT NULL,
    date TEXT DEFAULT '',
    category TEXT DEFAULT 'Arts',
    poster_url TEXT DEFAULT '',
    first_place_name TEXT DEFAULT '',
    first_place_chest_no TEXT DEFAULT '',
    first_place_team_id TEXT DEFAULT '',
    second_place_name TEXT DEFAULT '',
    second_place_chest_no TEXT DEFAULT '',
    second_place_team_id TEXT DEFAULT '',
    third_place_name TEXT DEFAULT '',
    third_place_chest_no TEXT DEFAULT '',
    third_place_team_id TEXT DEFAULT '',
    points_first INTEGER DEFAULT 50,
    points_second INTEGER DEFAULT 30,
    points_third INTEGER DEFAULT 15,
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS housing_gallery (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    caption TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    date TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS credentials (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL,
    username TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    club_id TEXT DEFAULT '',
    label TEXT DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS portal_users (
    uid TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    email TEXT DEFAULT '',
    ad_no TEXT DEFAULT '',
    about TEXT DEFAULT '',
    notify_announcements INTEGER DEFAULT 1,
    notify_results INTEGER DEFAULT 1,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT ''
  )`,
];

export async function ensureTursoSchema(): Promise<boolean> {
  const client = getTursoClient();
  if (!client) return false;
  if (schemaReady) return true;
  await client.batch(
    SCHEMA_STATEMENTS.map((sql) => ({ sql })),
    'write'
  );
  schemaReady = true;
  return true;
}

function s(v: unknown): string {
  return typeof v === 'string' ? v : v == null ? '' : String(v);
}

function n(v: unknown, fallback = 0): number {
  const num = Number(v);
  return Number.isFinite(num) ? num : fallback;
}

function parseEntries(raw: unknown): unknown[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export interface TursoStoredCredential {
  id: string;
  role: 'admin' | 'club' | 'highlights' | 'outreach' | 'housing';
  username: string;
  password: { salt: string; hash: string };
  clubId?: string;
  label?: string;
}

export interface TursoPortalUserRecord {
  uid: string;
  displayName: string;
  email: string;
  adNo: string;
  about: string;
  notifyAnnouncements: boolean;
  notifyResults: boolean;
  password: { salt: string; hash: string };
  createdAt: string;
}

export async function loadAllOverridesFromTurso(): Promise<Record<string, unknown>> {
  const client = getTursoClient();
  if (!client) return {};
  await ensureTursoSchema();

  const overrides: Record<string, unknown> = {};

  const cfgRes = await client.execute({
    sql: 'SELECT * FROM site_config WHERE id = ?',
    args: ['default'],
  });
  if (cfgRes.rows.length > 0) {
    const r = cfgRes.rows[0];
    overrides.siteConfig = {
      logoUrl: s(r.logo_url),
      heroImageUrl: s(r.hero_image_url),
      chronicleImageUrl: s(r.chronicle_image_url),
      homeTitle: s(r.home_title),
      homeTagline: s(r.home_tagline),
      homeDescription: s(r.home_description),
      housingLocked: Number(r.housing_locked) !== 0,
      housingMessage: s(r.housing_message),
    };
  }

  const membersRes = await client.execute('SELECT * FROM members ORDER BY sort_order ASC, id ASC');
  if (membersRes.rows.length > 0) {
    const mapMember = (r: Record<string, unknown>) => ({
      id: s(r.id),
      tier: s(r.tier),
      name: s(r.name),
      adNo: s(r.ad_no),
      role: s(r.role),
      about: s(r.about),
      address: s(r.address),
      expertise: s(r.expertise),
      ...(s(r.avatar_url) ? { avatarUrl: s(r.avatar_url) } : {}),
      ...(s(r.email) ? { email: s(r.email) } : {}),
      ...(s(r.phone) ? { phone: s(r.phone) } : {}),
    });
    const core = membersRes.rows.filter((r) => r.tier === 'core').map(mapMember);
    const sub = membersRes.rows.filter((r) => r.tier === 'sub').map(mapMember);
    const stu = membersRes.rows.filter((r) => r.tier === 'student').map(mapMember);
    if (core.length > 0) overrides.coreCommittee = core;
    if (sub.length > 0) overrides.subCommittee = sub;
    if (stu.length > 0) overrides.students = stu;
  }

  const clubsRes = await client.execute('SELECT * FROM clubs ORDER BY sort_order ASC, id ASC');
  if (clubsRes.rows.length > 0) {
    overrides.clubs = clubsRes.rows.map((r) => ({
      id: s(r.id),
      name: s(r.name),
      shortName: s(r.short_name),
      tagline: s(r.tagline),
      description: s(r.description),
      chairmanName: s(r.chairman_name),
      chairmanAdNo: s(r.chairman_ad_no),
      ...(s(r.chairman_avatar) ? { chairmanAvatar: s(r.chairman_avatar) } : {}),
      convenerName: s(r.convener_name),
      convenerAdNo: s(r.convener_ad_no),
      ...(s(r.convener_avatar) ? { convenerAvatar: s(r.convener_avatar) } : {}),
      points: n(r.points),
      accentColor: s(r.accent_color),
    }));
  }

  const annRes = await client.execute('SELECT * FROM announcements ORDER BY sort_order ASC, date DESC');
  if (annRes.rows.length > 0) {
    overrides.announcements = annRes.rows.map((r) => ({
      id: s(r.id),
      title: s(r.title),
      clubId: s(r.club_id),
      date: s(r.date),
      venue: s(r.venue),
      description: s(r.description),
      category: s(r.category),
      ...(s(r.image_url) ? { imageUrl: s(r.image_url) } : {}),
    }));
  }

  const perRes = await client.execute('SELECT * FROM result_periods ORDER BY sort_order ASC, id ASC');
  if (perRes.rows.length > 0) {
    overrides.periods = perRes.rows.map((r) => ({
      id: s(r.id),
      name: s(r.name),
      startDate: s(r.start_date),
      endDate: s(r.end_date),
      kind: s(r.kind) === 'archive' ? 'archive' : 'active',
    }));
  }

  const compRes = await client.execute('SELECT * FROM competition_results ORDER BY sort_order ASC, date DESC');
  if (compRes.rows.length > 0) {
    overrides.results = compRes.rows.map((r) => ({
      id: s(r.id),
      programName: s(r.program_name),
      clubId: s(r.club_id),
      date: s(r.date),
      periodId: s(r.period_id),
      ...(s(r.conducted_by) ? { conductedBy: s(r.conducted_by) } : {}),
      ...(s(r.poster_url) ? { posterUrl: s(r.poster_url) } : {}),
      entries: parseEntries(r.entries_json),
      firstPlaceName: s(r.first_place_name),
      firstPlaceAdNo: s(r.first_place_ad_no),
      secondPlaceName: s(r.second_place_name),
      secondPlaceAdNo: s(r.second_place_ad_no),
      thirdPlaceName: s(r.third_place_name),
      thirdPlaceAdNo: s(r.third_place_ad_no),
      pointsFirst: n(r.points_first, 50),
      pointsSecond: n(r.points_second, 30),
      pointsThird: n(r.points_third, 15),
    }));
  }

  const hlRes = await client.execute('SELECT * FROM highlights ORDER BY sort_order ASC, date DESC');
  if (hlRes.rows.length > 0) {
    overrides.highlights = hlRes.rows.map((r) => ({
      id: s(r.id),
      programName: s(r.program_name),
      studentName: s(r.student_name),
      date: s(r.date),
      prize: s(r.prize),
      points: n(r.points),
      ...(s(r.poster_url) ? { posterUrl: s(r.poster_url) } : {}),
      ...(s(r.notes) ? { notes: s(r.notes) } : {}),
    }));
  }

  const outRes = await client.execute('SELECT * FROM outreach ORDER BY sort_order ASC, date DESC');
  if (outRes.rows.length > 0) {
    overrides.outreach = outRes.rows.map((r) => ({
      id: s(r.id),
      studentName: s(r.student_name),
      date: s(r.date),
      topic: s(r.topic),
      platform: s(r.platform),
      workType: s(r.work_type),
      points: n(r.points, 10),
      ...(s(r.link_url) ? { linkUrl: s(r.link_url) } : {}),
      ...(s(r.image_url) ? { imageUrl: s(r.image_url) } : {}),
    }));
  }

  const libRes = await client.execute('SELECT * FROM library_items ORDER BY sort_order ASC, id ASC');
  if (libRes.rows.length > 0) {
    overrides.library = libRes.rows.map((r) => ({
      id: s(r.id),
      title: s(r.title),
      author: s(r.author),
      category: s(r.category),
      summary: s(r.summary),
      year: s(r.year),
      ...(s(r.download_url) ? { downloadUrl: s(r.download_url) } : {}),
      ...(s(r.content_preview) ? { contentPreview: s(r.content_preview) } : {}),
      ...(s(r.content) ? { content: s(r.content) } : {}),
    }));
  }

  const achRes = await client.execute('SELECT * FROM achievements ORDER BY sort_order ASC, date DESC');
  if (achRes.rows.length > 0) {
    overrides.achievements = achRes.rows.map((r) => ({
      id: s(r.id),
      title: s(r.title),
      date: s(r.date),
      awardType: s(r.award_type),
      description: s(r.description),
      imageUrl: s(r.image_url),
    }));
  }

  const galRes = await client.execute('SELECT * FROM gallery_items ORDER BY sort_order ASC, date DESC');
  if (galRes.rows.length > 0) {
    overrides.gallery = galRes.rows.map((r) => ({
      id: s(r.id),
      title: s(r.title),
      caption: s(r.caption),
      mediaType: s(r.media_type) === 'video' ? 'video' : 'photo',
      mediaUrl: s(r.media_url),
      date: s(r.date),
    }));
  }

  const hsEntRes = await client.execute('SELECT * FROM housing_entries ORDER BY sort_order ASC, id ASC');
  if (hsEntRes.rows.length > 0) {
    overrides.housing = hsEntRes.rows.map((r) => ({
      id: s(r.id),
      unitName: s(r.unit_name),
      residentName: s(r.resident_name),
      roleOrNote: s(r.role_or_note),
      ...(s(r.contact) ? { contact: s(r.contact) } : {}),
      description: s(r.description),
      ...(s(r.image_url) ? { imageUrl: s(r.image_url) } : {}),
    }));
  }

  const [hsTeams, hsStus, hsProgs, hsRes, hsGal] = await Promise.all([
    client.execute('SELECT * FROM housing_teams ORDER BY sort_order ASC, id ASC'),
    client.execute('SELECT * FROM housing_students ORDER BY sort_order ASC, id ASC'),
    client.execute('SELECT * FROM housing_programs ORDER BY sort_order ASC, date DESC'),
    client.execute('SELECT * FROM housing_results ORDER BY sort_order ASC, date DESC'),
    client.execute('SELECT * FROM housing_gallery ORDER BY sort_order ASC, date DESC'),
  ]);

  if (
    hsTeams.rows.length > 0 ||
    hsStus.rows.length > 0 ||
    hsProgs.rows.length > 0 ||
    hsRes.rows.length > 0 ||
    hsGal.rows.length > 0
  ) {
    overrides.housingPortal = {
      teams: hsTeams.rows.map((r) => ({
        id: s(r.id),
        name: s(r.name),
        ...(s(r.tagline) ? { tagline: s(r.tagline) } : {}),
        ...(s(r.photo_url) ? { photoUrl: s(r.photo_url) } : {}),
        ...(s(r.accent_color) ? { accentColor: s(r.accent_color) } : {}),
      })),
      students: hsStus.rows.map((r) => ({
        id: s(r.id),
        name: s(r.name),
        chestNo: s(r.chest_no),
        teamId: s(r.team_id),
        ...(s(r.avatar_url) ? { avatarUrl: s(r.avatar_url) } : {}),
        ...(s(r.bio) ? { bio: s(r.bio) } : {}),
        ...(s(r.skills) ? { skills: s(r.skills) } : {}),
        ...(s(r.room) ? { room: s(r.room) } : {}),
        ...(s(r.phone) ? { phone: s(r.phone) } : {}),
        ...(s(r.email) ? { email: s(r.email) } : {}),
      })),
      programs: hsProgs.rows.map((r) => ({
        id: s(r.id),
        title: s(r.title),
        date: s(r.date),
        venue: s(r.venue),
        category: s(r.category),
        description: s(r.description),
        ...(s(r.image_url) ? { imageUrl: s(r.image_url) } : {}),
        isAnnouncement: Number(r.is_announcement) !== 0,
        ...(s(r.team_id) ? { teamId: s(r.team_id) } : {}),
      })),
      results: hsRes.rows.map((r) => ({
        id: s(r.id),
        programName: s(r.program_name),
        date: s(r.date),
        category: s(r.category) === 'Sports' ? 'Sports' : 'Arts',
        ...(s(r.poster_url) ? { posterUrl: s(r.poster_url) } : {}),
        firstPlaceName: s(r.first_place_name),
        ...(s(r.first_place_chest_no) ? { firstPlaceChestNo: s(r.first_place_chest_no) } : {}),
        ...(s(r.first_place_team_id) ? { firstPlaceTeamId: s(r.first_place_team_id) } : {}),
        secondPlaceName: s(r.second_place_name),
        ...(s(r.second_place_chest_no) ? { secondPlaceChestNo: s(r.second_place_chest_no) } : {}),
        ...(s(r.second_place_team_id) ? { secondPlaceTeamId: s(r.second_place_team_id) } : {}),
        thirdPlaceName: s(r.third_place_name),
        ...(s(r.third_place_chest_no) ? { thirdPlaceChestNo: s(r.third_place_chest_no) } : {}),
        ...(s(r.third_place_team_id) ? { thirdPlaceTeamId: s(r.third_place_team_id) } : {}),
        pointsFirst: n(r.points_first, 50),
        pointsSecond: n(r.points_second, 30),
        pointsThird: n(r.points_third, 15),
      })),
      gallery: hsGal.rows.map((r) => ({
        id: s(r.id),
        title: s(r.title),
        caption: s(r.caption),
        imageUrl: s(r.image_url),
        date: s(r.date),
      })),
    };
  }

  return overrides;
}

export async function saveSiteConfigToTurso(config: Record<string, unknown>): Promise<void> {
  const client = getTursoClient();
  if (!client) return;
  await ensureTursoSchema();
  await client.execute({
    sql: `INSERT INTO site_config (
      id, logo_url, hero_image_url, chronicle_image_url, home_title, home_tagline,
      home_description, housing_locked, housing_message, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      logo_url = excluded.logo_url,
      hero_image_url = excluded.hero_image_url,
      chronicle_image_url = excluded.chronicle_image_url,
      home_title = excluded.home_title,
      home_tagline = excluded.home_tagline,
      home_description = excluded.home_description,
      housing_locked = excluded.housing_locked,
      housing_message = excluded.housing_message,
      updated_at = CURRENT_TIMESTAMP`,
    args: [
      'default',
      s(config.logoUrl),
      s(config.heroImageUrl),
      s(config.chronicleImageUrl),
      s(config.homeTitle),
      s(config.homeTagline),
      s(config.homeDescription),
      config.housingLocked === false ? 0 : 1,
      s(config.housingMessage),
    ],
  });
}

export async function replaceSectionInTurso(
  section: string,
  items: Record<string, unknown>[]
): Promise<void> {
  const client = getTursoClient();
  if (!client) return;
  await ensureTursoSchema();

  const stmts: InStatement[] = [];

  if (section === 'coreCommittee' || section === 'subCommittee' || section === 'students') {
    const tier = section === 'coreCommittee' ? 'core' : section === 'subCommittee' ? 'sub' : 'student';
    stmts.push({ sql: 'DELETE FROM members WHERE tier = ?', args: [tier] });
    items.forEach((m, idx) => {
      stmts.push({
        sql: `INSERT INTO members (id, tier, name, ad_no, role, about, address, expertise, avatar_url, email, phone, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          s(m.id),
          tier,
          s(m.name),
          s(m.adNo),
          s(m.role),
          s(m.about),
          s(m.address),
          s(m.expertise),
          s(m.avatarUrl),
          s(m.email),
          s(m.phone),
          idx,
        ],
      });
    });
  } else if (section === 'clubs') {
    stmts.push({ sql: 'DELETE FROM clubs' });
    items.forEach((c, idx) => {
      stmts.push({
        sql: `INSERT INTO clubs (id, name, short_name, tagline, description, chairman_name, chairman_ad_no, chairman_avatar, convener_name, convener_ad_no, convener_avatar, points, accent_color, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          s(c.id),
          s(c.name),
          s(c.shortName),
          s(c.tagline),
          s(c.description),
          s(c.chairmanName),
          s(c.chairmanAdNo),
          s(c.chairmanAvatar),
          s(c.convenerName),
          s(c.convenerAdNo),
          s(c.convenerAvatar),
          n(c.points),
          s(c.accentColor || '#0F5132'),
          idx,
        ],
      });
    });
  } else if (section === 'announcements') {
    stmts.push({ sql: 'DELETE FROM announcements' });
    items.forEach((a, idx) => {
      stmts.push({
        sql: `INSERT INTO announcements (id, title, club_id, date, venue, description, category, image_url, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          s(a.id),
          s(a.title),
          s(a.clubId),
          s(a.date),
          s(a.venue),
          s(a.description),
          s(a.category),
          s(a.imageUrl),
          idx,
        ],
      });
    });
  } else if (section === 'periods') {
    stmts.push({ sql: 'DELETE FROM result_periods' });
    items.forEach((p, idx) => {
      stmts.push({
        sql: `INSERT INTO result_periods (id, name, start_date, end_date, kind, sort_order)
              VALUES (?, ?, ?, ?, ?, ?)`,
        args: [s(p.id), s(p.name), s(p.startDate), s(p.endDate), s(p.kind || 'active'), idx],
      });
    });
  } else if (section === 'results') {
    stmts.push({ sql: 'DELETE FROM competition_results' });
    items.forEach((r, idx) => {
      stmts.push({
        sql: `INSERT INTO competition_results (
          id, program_name, club_id, date, period_id, conducted_by, poster_url, entries_json,
          first_place_name, first_place_ad_no, second_place_name, second_place_ad_no,
          third_place_name, third_place_ad_no, points_first, points_second, points_third, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          s(r.id),
          s(r.programName),
          s(r.clubId),
          s(r.date),
          s(r.periodId),
          s(r.conductedBy),
          s(r.posterUrl),
          JSON.stringify(Array.isArray(r.entries) ? r.entries : []),
          s(r.firstPlaceName),
          s(r.firstPlaceAdNo),
          s(r.secondPlaceName),
          s(r.secondPlaceAdNo),
          s(r.thirdPlaceName),
          s(r.thirdPlaceAdNo),
          n(r.pointsFirst, 50),
          n(r.pointsSecond, 30),
          n(r.pointsThird, 15),
          idx,
        ],
      });
    });
  } else if (section === 'highlights') {
    stmts.push({ sql: 'DELETE FROM highlights' });
    items.forEach((h, idx) => {
      stmts.push({
        sql: `INSERT INTO highlights (id, program_name, student_name, date, prize, points, poster_url, notes, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          s(h.id),
          s(h.programName),
          s(h.studentName),
          s(h.date),
          s(h.prize),
          n(h.points),
          s(h.posterUrl),
          s(h.notes),
          idx,
        ],
      });
    });
  } else if (section === 'outreach') {
    stmts.push({ sql: 'DELETE FROM outreach' });
    items.forEach((o, idx) => {
      stmts.push({
        sql: `INSERT INTO outreach (id, student_name, date, topic, platform, work_type, points, link_url, image_url, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          s(o.id),
          s(o.studentName),
          s(o.date),
          s(o.topic),
          s(o.platform),
          s(o.workType),
          n(o.points, 10),
          s(o.linkUrl),
          s(o.imageUrl),
          idx,
        ],
      });
    });
  } else if (section === 'library') {
    stmts.push({ sql: 'DELETE FROM library_items' });
    items.forEach((l, idx) => {
      stmts.push({
        sql: `INSERT INTO library_items (id, title, author, category, summary, year, download_url, content_preview, content, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          s(l.id),
          s(l.title),
          s(l.author),
          s(l.category),
          s(l.summary),
          s(l.year),
          s(l.downloadUrl),
          s(l.contentPreview),
          s(l.content),
          idx,
        ],
      });
    });
  } else if (section === 'achievements') {
    stmts.push({ sql: 'DELETE FROM achievements' });
    items.forEach((a, idx) => {
      stmts.push({
        sql: `INSERT INTO achievements (id, title, date, award_type, description, image_url, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [s(a.id), s(a.title), s(a.date), s(a.awardType), s(a.description), s(a.imageUrl), idx],
      });
    });
  } else if (section === 'gallery') {
    stmts.push({ sql: 'DELETE FROM gallery_items' });
    items.forEach((g, idx) => {
      stmts.push({
        sql: `INSERT INTO gallery_items (id, title, caption, media_type, media_url, date, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [s(g.id), s(g.title), s(g.caption), s(g.mediaType || 'photo'), s(g.mediaUrl), s(g.date), idx],
      });
    });
  } else if (section === 'housing') {
    stmts.push({ sql: 'DELETE FROM housing_entries' });
    items.forEach((h, idx) => {
      stmts.push({
        sql: `INSERT INTO housing_entries (id, unit_name, resident_name, role_or_note, contact, description, image_url, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          s(h.id),
          s(h.unitName),
          s(h.residentName),
          s(h.roleOrNote),
          s(h.contact),
          s(h.description),
          s(h.imageUrl),
          idx,
        ],
      });
    });
  }

  if (stmts.length > 0) {
    await client.batch(stmts, 'write');
  }
}

export async function replaceHousingPortalInTurso(portal: {
  teams: Record<string, unknown>[];
  students: Record<string, unknown>[];
  programs: Record<string, unknown>[];
  results: Record<string, unknown>[];
  gallery: Record<string, unknown>[];
}): Promise<void> {
  const client = getTursoClient();
  if (!client) return;
  await ensureTursoSchema();

  const stmts: InStatement[] = [
    { sql: 'DELETE FROM housing_teams' },
    { sql: 'DELETE FROM housing_students' },
    { sql: 'DELETE FROM housing_programs' },
    { sql: 'DELETE FROM housing_results' },
    { sql: 'DELETE FROM housing_gallery' },
  ];

  portal.teams.forEach((t, idx) => {
    stmts.push({
      sql: 'INSERT INTO housing_teams (id, name, tagline, photo_url, accent_color, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      args: [s(t.id), s(t.name), s(t.tagline), s(t.photoUrl), s(t.accentColor || '#0F5132'), idx],
    });
  });

  portal.students.forEach((st, idx) => {
    stmts.push({
      sql: `INSERT INTO housing_students (id, name, chest_no, team_id, avatar_url, bio, skills, room, phone, email, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        s(st.id),
        s(st.name),
        s(st.chestNo),
        s(st.teamId),
        s(st.avatarUrl),
        s(st.bio),
        s(st.skills),
        s(st.room),
        s(st.phone),
        s(st.email),
        idx,
      ],
    });
  });

  portal.programs.forEach((p, idx) => {
    stmts.push({
      sql: `INSERT INTO housing_programs (id, title, date, venue, category, description, image_url, is_announcement, team_id, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        s(p.id),
        s(p.title),
        s(p.date),
        s(p.venue),
        s(p.category),
        s(p.description),
        s(p.imageUrl),
        p.isAnnouncement === false ? 0 : 1,
        s(p.teamId),
        idx,
      ],
    });
  });

  portal.results.forEach((r, idx) => {
    stmts.push({
      sql: `INSERT INTO housing_results (
        id, program_name, date, category, poster_url,
        first_place_name, first_place_chest_no, first_place_team_id,
        second_place_name, second_place_chest_no, second_place_team_id,
        third_place_name, third_place_chest_no, third_place_team_id,
        points_first, points_second, points_third, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        s(r.id),
        s(r.programName),
        s(r.date),
        s(r.category) === 'Sports' ? 'Sports' : 'Arts',
        s(r.posterUrl),
        s(r.firstPlaceName),
        s(r.firstPlaceChestNo),
        s(r.firstPlaceTeamId),
        s(r.secondPlaceName),
        s(r.secondPlaceChestNo),
        s(r.secondPlaceTeamId),
        s(r.thirdPlaceName),
        s(r.thirdPlaceChestNo),
        s(r.thirdPlaceTeamId),
        n(r.pointsFirst, 50),
        n(r.pointsSecond, 30),
        n(r.pointsThird, 15),
        idx,
      ],
    });
  });

  portal.gallery.forEach((g, idx) => {
    stmts.push({
      sql: 'INSERT INTO housing_gallery (id, title, caption, image_url, date, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      args: [s(g.id), s(g.title), s(g.caption), s(g.imageUrl), s(g.date), idx],
    });
  });

  await client.batch(stmts, 'write');
}

export async function loadCredentialsFromTurso(): Promise<TursoStoredCredential[]> {
  const client = getTursoClient();
  if (!client) return [];
  await ensureTursoSchema();
  const res = await client.execute('SELECT * FROM credentials ORDER BY role ASC, id ASC');
  return res.rows.map((r) => ({
    id: s(r.id),
    role: s(r.role) as TursoStoredCredential['role'],
    username: s(r.username),
    password: {
      salt: s(r.password_salt),
      hash: s(r.password_hash),
    },
    ...(s(r.club_id) ? { clubId: s(r.club_id) } : {}),
    ...(s(r.label) ? { label: s(r.label) } : {}),
  }));
}

export async function saveCredentialsToTurso(creds: TursoStoredCredential[]): Promise<void> {
  const client = getTursoClient();
  if (!client) return;
  await ensureTursoSchema();
  const stmts: InStatement[] = [{ sql: 'DELETE FROM credentials' }];
  for (const c of creds) {
    stmts.push({
      sql: `INSERT INTO credentials (id, role, username, password_salt, password_hash, club_id, label)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [c.id, c.role, c.username, c.password.salt, c.password.hash, c.clubId || '', c.label || ''],
    });
  }
  await client.batch(stmts, 'write');
}

export async function loadPortalUsersFromTurso(): Promise<TursoPortalUserRecord[]> {
  const client = getTursoClient();
  if (!client) return [];
  await ensureTursoSchema();
  const res = await client.execute('SELECT * FROM portal_users ORDER BY created_at DESC');
  return res.rows.map((r) => ({
    uid: s(r.uid),
    displayName: s(r.display_name),
    email: s(r.email),
    adNo: s(r.ad_no),
    about: s(r.about),
    notifyAnnouncements: Number(r.notify_announcements) !== 0,
    notifyResults: Number(r.notify_results) !== 0,
    password: {
      salt: s(r.password_salt),
      hash: s(r.password_hash),
    },
    createdAt: s(r.created_at),
  }));
}

export async function upsertPortalUserInTurso(user: TursoPortalUserRecord): Promise<void> {
  const client = getTursoClient();
  if (!client) return;
  await ensureTursoSchema();
  await client.execute({
    sql: `INSERT INTO portal_users (
      uid, display_name, email, ad_no, about, notify_announcements, notify_results,
      password_salt, password_hash, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(uid) DO UPDATE SET
      display_name = excluded.display_name,
      email = excluded.email,
      ad_no = excluded.ad_no,
      about = excluded.about,
      notify_announcements = excluded.notify_announcements,
      notify_results = excluded.notify_results,
      password_salt = excluded.password_salt,
      password_hash = excluded.password_hash`,
    args: [
      user.uid,
      user.displayName,
      user.email,
      user.adNo,
      user.about,
      user.notifyAnnouncements ? 1 : 0,
      user.notifyResults ? 1 : 0,
      user.password.salt,
      user.password.hash,
      user.createdAt,
    ] as InValue[],
  });
}

export async function getTursoTableCounts(): Promise<Record<string, number>> {
  const client = getTursoClient();
  if (!client) return {};
  await ensureTursoSchema();
  const tables = [
    'site_config',
    'members',
    'clubs',
    'announcements',
    'result_periods',
    'competition_results',
    'highlights',
    'outreach',
    'library_items',
    'achievements',
    'gallery_items',
    'housing_entries',
    'housing_teams',
    'housing_students',
    'housing_programs',
    'housing_results',
    'housing_gallery',
    'credentials',
    'portal_users',
  ];
  const counts: Record<string, number> = {};
  for (const tbl of tables) {
    const res = await client.execute(`SELECT COUNT(*) AS cnt FROM ${tbl}`);
    counts[tbl] = Number(res.rows[0]?.cnt ?? 0);
  }
  return counts;
}
