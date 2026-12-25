export type MemberTier = 'core' | 'sub' | 'student';

export interface Member {
  id: string;
  name: string;
  adNo: string;
  role: string;
  tier: MemberTier;
  about: string;
  address: string;
  expertise: string;
  avatarUrl?: string;
  email?: string;
  phone?: string;
}

export interface Club {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  chairmanName: string;
  chairmanAdNo: string;
  chairmanAvatar?: string;
  convenerName: string;
  convenerAdNo: string;
  convenerAvatar?: string;
  points: number;
  accentColor: string;
}

export interface Announcement {
  id: string;
  title: string;
  clubId: string;
  date: string; // YYYY-MM-DD
  venue: string;
  description: string;
  category: string;
  imageUrl?: string;
}

export interface ResultPeriod {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  kind: 'archive' | 'active';
}

export interface ParticipantEntry {
  id: string;
  studentName: string;
  marks?: number | null;
  totalMarks?: number | null;
  grade?: string;
  rank?: number | null;
}

export interface CompetitionResult {
  id: string;
  programName: string;
  clubId: string;
  date: string; // YYYY-MM-DD
  periodId: string;
  conductedBy?: string;
  posterUrl?: string;
  entries: ParticipantEntry[];
  // Legacy summary fields derived/synced automatically for compatibility
  firstPlaceName: string;
  firstPlaceAdNo: string;
  secondPlaceName: string;
  secondPlaceAdNo: string;
  thirdPlaceName: string;
  thirdPlaceAdNo: string;
  pointsFirst: number;
  pointsSecond: number;
  pointsThird: number;
}

export interface HighlightEntry {
  id: string;
  programName: string;
  studentName: string;
  date: string;
  prize: string;
  points: number;
  posterUrl?: string;
  notes?: string;
}

export interface OutreachEntry {
  id: string;
  studentName: string;
  date: string;
  topic: string;
  platform: string; // Web / App name
  workType: string; // Poem, Essay, Article, Story, Review, etc.
  points: number; // Default 10
  linkUrl?: string;
  imageUrl?: string;
}

export type LibraryCategory = 'Books' | 'Articles' | 'Essays' | 'Study Notes';

export interface LibraryItem {
  id: string;
  title: string;
  author: string;
  category: LibraryCategory;
  summary: string;
  year: string;
  downloadUrl?: string;
  contentPreview?: string;
  content?: string;
}

export interface Achievement {
  id: string;
  title: string;
  date: string;
  awardType: string;
  description: string;
  imageUrl: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  mediaType: 'photo' | 'video';
  mediaUrl: string;
  date: string;
}

export interface HousingEntry {
  id: string;
  unitName: string;
  residentName: string;
  roleOrNote: string;
  contact?: string;
  description: string;
  imageUrl?: string;
}

export interface HousingTeam {
  id: string;
  name: string;
  tagline?: string;
  photoUrl?: string;
  accentColor?: string;
}

export interface HousingStudent {
  id: string;
  name: string;
  chestNo: string;
  teamId: string;
  avatarUrl?: string;
  bio?: string;
  skills?: string;
  room?: string;
  phone?: string;
  email?: string;
}

export interface HousingProgram {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  venue: string;
  category: string;
  description: string;
  imageUrl?: string;
  isAnnouncement?: boolean;
  teamId?: string;
}

export interface HousingResult {
  id: string;
  programName: string;
  date: string; // YYYY-MM-DD
  category?: 'Sports' | 'Arts';
  posterUrl?: string;
  firstPlaceName: string;
  firstPlaceChestNo?: string;
  firstPlaceTeamId?: string;
  secondPlaceName: string;
  secondPlaceChestNo?: string;
  secondPlaceTeamId?: string;
  thirdPlaceName: string;
  thirdPlaceChestNo?: string;
  thirdPlaceTeamId?: string;
  pointsFirst: number;
  pointsSecond: number;
  pointsThird: number;
}

export interface HousingGalleryItem {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  date: string;
}

export interface HousingPortalData {
  teams: HousingTeam[];
  students: HousingStudent[];
  programs: HousingProgram[];
  results: HousingResult[];
  gallery: HousingGalleryItem[];
}

export interface SiteConfig {
  logoUrl?: string;
  heroImageUrl?: string;
  chronicleImageUrl?: string;
  homeTitle?: string;
  homeTagline?: string;
  homeDescription?: string;
  housingLocked?: boolean;
  housingMessage?: string;
}

export interface ClassDataState {
  coreCommittee: Member[];
  subCommittee: Member[];
  students: Member[];
  clubs: Club[];
  announcements: Announcement[];
  periods: ResultPeriod[];
  results: CompetitionResult[];
  highlights: HighlightEntry[];
  outreach: OutreachEntry[];
  library: LibraryItem[];
  achievements: Achievement[];
  gallery: GalleryItem[];
  housing?: HousingEntry[];
  housingPortal?: HousingPortalData;
  siteConfig?: SiteConfig;
}

export interface CredentialSummary {
  id: string;
  role: 'admin' | 'club' | 'highlights' | 'outreach' | 'housing';
  username: string;
  clubId?: string;
  label?: string;
}

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  adNo?: string;
  about?: string;
  notifyAnnouncements: boolean;
  notifyResults: boolean;
  authSource: 'firebase' | 'portal';
  isAdmin?: boolean;
}

export type AccentTheme = 'emerald' | 'sapphire' | 'burgundy' | 'indigo' | 'bronze';

export type PortalLoginRole = 'admin' | 'club' | 'highlights' | 'outreach' | 'housing';

export type PageRoute =
  | 'home'
  | 'dashboard'
  | 'core'
  | 'sub'
  | 'clubs'
  | 'students'
  | 'announcements'
  | 'programs'
  | 'results'
  | 'highlights'
  | 'outreach'
  | 'awards'
  | 'library'
  | 'achievements'
  | 'gallery'
  | 'housing'
  | 'settings'
  | 'auth'
  | 'admin'
  | 'clubBoard'
  | 'highlightsBoard'
  | 'outreachBoard'
  | 'housingBoard'
  | 'profile';
