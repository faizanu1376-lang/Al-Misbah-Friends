import type {
  AppUser,
  ClassDataState,
  CompetitionResult,
  CredentialSummary,
  HighlightEntry,
  HousingPortalData,
  OutreachEntry,
  PortalLoginRole,
  SiteConfig,
} from '../types';

export function isSafeMediaUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function fetchClassOverrides(): Promise<Partial<ClassDataState>> {
  const res = await fetch('/api/data');
  if (!res.ok) return {};
  const data = (await res.json()) as { overrides?: Partial<ClassDataState> };
  return data.overrides || {};
}

export async function saveClassSection<K extends keyof ClassDataState>(
  section: K,
  items: ClassDataState[K],
  adminToken: string
): Promise<void> {
  const res = await fetch(`/api/data/${section}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ items }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'Failed to save changes.');
  }
}

export async function saveSiteConfig(config: SiteConfig, adminToken: string): Promise<SiteConfig> {
  const res = await fetch('/api/site-config', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ config }),
  });
  const body = (await res.json().catch(() => ({}))) as { siteConfig?: SiteConfig; error?: string };
  if (!res.ok || !body.siteConfig) {
    throw new Error(body.error || 'Failed to save home page branding.');
  }
  return body.siteConfig;
}

export async function saveClubResults(
  clubId: string,
  clubResults: CompetitionResult[],
  otherClubsResults: CompetitionResult[],
  token: string
): Promise<CompetitionResult[]> {
  const res = await fetch('/api/club/results', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ clubId, clubResults, otherClubsResults }),
  });
  const body = (await res.json().catch(() => ({}))) as { results?: CompetitionResult[]; error?: string };
  if (!res.ok || !body.results) throw new Error(body.error || 'Could not publish club result.');
  return body.results;
}

export async function saveHighlights(items: HighlightEntry[], token: string): Promise<void> {
  const res = await fetch('/api/highlights', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ items }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'Could not save highlights.');
  }
}

export async function saveOutreach(items: OutreachEntry[], token: string): Promise<void> {
  const res = await fetch('/api/outreach', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ items }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'Could not save outreach entries.');
  }
}

export async function saveHousingPortal(
  housingPortal: HousingPortalData,
  token: string
): Promise<HousingPortalData> {
  const res = await fetch('/api/housing', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ housingPortal }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    housingPortal?: HousingPortalData;
    error?: string;
  };
  if (!res.ok || !body.housingPortal) {
    throw new Error(body.error || 'Could not save housing portal changes.');
  }
  return body.housingPortal;
}

export async function uploadGalleryMedia(
  file: File,
  token: string
): Promise<{ url: string; mediaType: 'photo' | 'video' }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ dataUrl }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    url?: string;
    mediaType?: 'photo' | 'video';
    error?: string;
  };
  if (!res.ok || !body.url || !body.mediaType) {
    throw new Error(body.error || 'Upload failed.');
  }
  return { url: body.url, mediaType: body.mediaType };
}

export async function loginRoleAccount(
  role: PortalLoginRole,
  username: string,
  password: string,
  clubId?: string
): Promise<{
  token: string;
  role: PortalLoginRole;
  username: string;
  credId: string;
  clubId: string | null;
  label: string;
}> {
  const res = await fetch('/api/role/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role, username, password, ...(clubId ? { clubId } : {}) }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    token?: string;
    role?: PortalLoginRole;
    username?: string;
    credId?: string;
    clubId?: string | null;
    label?: string;
    error?: string;
  };
  if (!res.ok || !body.token || !body.role) {
    throw new Error(body.error || 'Invalid credentials.');
  }
  return {
    token: body.token,
    role: body.role,
    username: body.username || username,
    credId: body.credId || '',
    clubId: body.clubId || null,
    label: body.label || username,
  };
}

export async function fetchAdminCredentials(token: string): Promise<CredentialSummary[]> {
  const res = await fetch('/api/admin/credentials', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Unable to load credentials.');
  const body = (await res.json()) as { credentials: CredentialSummary[] };
  return body.credentials;
}

export async function addAdminCredential(
  token: string,
  payload: { role: PortalLoginRole; username: string; password: string; clubId?: string; label?: string }
): Promise<CredentialSummary[]> {
  const res = await fetch('/api/admin/credentials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as { credentials?: CredentialSummary[]; error?: string };
  if (!res.ok || !body.credentials) throw new Error(body.error || 'Could not add credential.');
  return body.credentials;
}

export async function updateAdminCredential(
  token: string,
  id: string,
  payload: { username?: string; password?: string; label?: string }
): Promise<CredentialSummary[]> {
  const res = await fetch(`/api/admin/credentials/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as { credentials?: CredentialSummary[]; error?: string };
  if (!res.ok || !body.credentials) throw new Error(body.error || 'Could not update credential.');
  return body.credentials;
}

export async function deleteAdminCredential(token: string, id: string): Promise<CredentialSummary[]> {
  const res = await fetch(`/api/admin/credentials/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = (await res.json().catch(() => ({}))) as { credentials?: CredentialSummary[]; error?: string };
  if (!res.ok || !body.credentials) throw new Error(body.error || 'Could not delete credential.');
  return body.credentials;
}

export async function updateOwnClubCredentials(
  token: string,
  payload: { username?: string; password?: string }
): Promise<string> {
  const res = await fetch('/api/club/credentials', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as { username?: string; error?: string };
  if (!res.ok || !body.username) throw new Error(body.error || 'Could not update credentials.');
  return body.username;
}

export async function registerPortalUser(payload: {
  displayName: string;
  email: string;
  adNo: string;
  password: string;
}): Promise<{ token: string; user: AppUser }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as { token?: string; user?: AppUser; error?: string };
  if (!res.ok || !body.token || !body.user) throw new Error(body.error || 'Registration failed.');
  return { token: body.token, user: body.user };
}

export async function loginPortalUser(identifier: string, password: string): Promise<{ token: string; user: AppUser }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  });
  const body = (await res.json().catch(() => ({}))) as { token?: string; user?: AppUser; error?: string };
  if (!res.ok || !body.token || !body.user) throw new Error(body.error || 'Login failed.');
  return { token: body.token, user: body.user };
}

export async function updatePortalProfile(
  token: string,
  payload: Partial<Pick<AppUser, 'displayName' | 'adNo' | 'about' | 'notifyAnnouncements' | 'notifyResults'>>
): Promise<AppUser> {
  const res = await fetch('/api/auth/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as { user?: AppUser; error?: string };
  if (!res.ok || !body.user) throw new Error(body.error || 'Failed to update profile.');
  return body.user;
}

export async function updatePortalPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const res = await fetch('/api/auth/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'Could not change password.');
  }
}
