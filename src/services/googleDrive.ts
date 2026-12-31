import { compressAvatarFile } from '@/lib/utils';

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const DRIVE_FOLDER_NAME = 'PingMe';

export interface DrivePhotoItem {
  id: string;
  name: string;
  directUrl: string;
  thumbnailUrl: string;
}

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleOAuthTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleGlobal {
  accounts?: {
    oauth2?: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (response: GoogleTokenResponse) => void;
        error_callback?: (error: { type?: string; message?: string }) => void;
      }) => GoogleOAuthTokenClient;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleGlobal;
  }
}

/**
 * Extracts a Google Drive file ID from common share/view/direct URL formats.
 */
export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();

  // https://drive.google.com/file/d/<ID>/view...
  if (host === 'drive.google.com' || host === 'drive.usercontent.google.com') {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([A-Za-z0-9_-]{10,})/);
    if (fileMatch) return fileMatch[1];

    const idParam = parsed.searchParams.get('id');
    if (idParam && /^[A-Za-z0-9_-]{10,}$/.test(idParam)) return idParam;
  }

  // https://lh3.googleusercontent.com/d/<ID>...
  if (/^lh\d+\.googleusercontent\.com$/.test(host)) {
    const lhMatch = parsed.pathname.match(/\/d\/([A-Za-z0-9_-]{10,})/);
    if (lhMatch) return lhMatch[1];
  }

  return null;
}

export function buildDriveDirectImageUrl(fileId: string, size = 400): string {
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w${size}`;
}

/**
 * Converts Google Drive share links into direct embeddable image URLs.
 * Leaves other URLs unchanged.
 */
export function normalizeSharedPhotoUrl(rawUrl: string): { url: string; convertedFromDrive: boolean } {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { url: '', convertedFromDrive: false };

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    const direct = buildDriveDirectImageUrl(driveId);
    const alreadyDirect = trimmed.startsWith(`https://lh3.googleusercontent.com/d/${driveId}`);
    return {
      url: direct,
      convertedFromDrive: !alreadyDirect,
    };
  }

  return { url: trimmed, convertedFromDrive: false };
}

export function resolveGoogleClientId(settingsClientId?: string | null): string | null {
  const custom = settingsClientId?.trim();
  if (custom) return custom;
  const envId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  return envId || null;
}

let gisLoadPromise: Promise<void> | null = null;

/**
 * Lazy-loads Google Identity Services only when the user explicitly clicks a Drive button.
 */
export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Drive sign-in requires a browser.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => {
        gisLoadPromise = null;
        reject(new Error('Could not load Google sign-in script. Check your internet connection.'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Could not load Google sign-in script. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

// Keep OAuth access token strictly in memory (never written to IndexedDB/localStorage)
let cachedToken: { value: string; clientId: string; expiresAt: number } | null = null;

export function clearDriveAccessToken(): void {
  cachedToken = null;
}

export async function requestDriveAccessToken(clientId: string): Promise<string> {
  if (cachedToken && cachedToken.clientId === clientId && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.value;
  }

  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Identity Services failed to initialize.');
  }

  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error_description || response.error || 'Google Drive authorization was cancelled.',
            ),
          );
          return;
        }
        cachedToken = {
          value: response.access_token,
          clientId,
          // Standard GIS implicit token expires in ~3600s
          expiresAt: Date.now() + 55 * 60 * 1000,
        };
        resolve(response.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Google sign-in popup was closed or blocked.'));
      },
    });
    client.requestAccessToken({ prompt: '' });
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

async function findOrCreatePingMeFolder(accessToken: string): Promise<string> {
  const query = encodeURIComponent(
    `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&pageSize=1`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!searchRes.ok) {
    throw new Error('Failed to check Google Drive folder.');
  }
  const searchData = (await searchRes.json()) as { files?: { id: string }[] };
  if (searchData.files && searchData.files[0]?.id) {
    return searchData.files[0].id;
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (!createRes.ok) {
    throw new Error('Failed to create PingMe folder in Google Drive.');
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function uploadPhotoToDrive(
  file: File,
  accessToken: string,
): Promise<{ fileId: string; url: string; previewDataUrl: string }> {
  // Compress to crisp 512px JPEG so uploads are fast and Drive stays lean
  const previewDataUrl = await compressAvatarFile(file, 512);
  const blob = await dataUrlToBlob(previewDataUrl);
  const folderId = await findOrCreatePingMeFolder(accessToken);

  const safeBase = (file.name || 'avatar')
    .replace(/\.[^.]+$/, '')
    .replace(/[^A-Za-z0-9_-]/g, '-')
    .slice(0, 40) || 'avatar';
  const fileName = `pingme-${safeBase}-${Date.now()}.jpg`;

  const metadata = {
    name: fileName,
    parents: [folderId],
    mimeType: 'image/jpeg',
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', blob, fileName);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    },
  );
  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Upload to Google Drive failed (${uploadRes.status}): ${errText.slice(0, 120)}`);
  }
  const uploaded = (await uploadRes.json()) as { id: string };

  // Make only this single image readable via link so QR viewers can display it without login
  const permRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(uploaded.id)}/permissions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
      }),
    },
  );
  if (!permRes.ok) {
    throw new Error(
      'Photo uploaded, but could not make it viewable by link. Please set sharing to "Anyone with the link" in Google Drive.',
    );
  }

  return {
    fileId: uploaded.id,
    url: buildDriveDirectImageUrl(uploaded.id),
    previewDataUrl,
  };
}

export async function listPingMeDrivePhotos(accessToken: string): Promise<DrivePhotoItem[]> {
  const query = encodeURIComponent("mimeType contains 'image/' and trashed = false");
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,thumbnailLink)&orderBy=createdTime desc&pageSize=24`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!res.ok) {
    throw new Error('Could not load photos from Google Drive.');
  }
  const data = (await res.json()) as {
    files?: { id: string; name: string; thumbnailLink?: string }[];
  };
  return (data.files ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    directUrl: buildDriveDirectImageUrl(f.id),
    thumbnailUrl: f.thumbnailLink || buildDriveDirectImageUrl(f.id, 200),
  }));
}

export async function ensureFilePubliclyReadable(fileId: string, accessToken: string): Promise<void> {
  await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role: 'reader', type: 'anyone' }),
    },
  );
}
