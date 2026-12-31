import { describe, expect, it } from 'vitest';
import {
  buildDriveDirectImageUrl,
  extractGoogleDriveFileId,
  normalizeSharedPhotoUrl,
} from '@/services/googleDrive';

describe('googleDrive link helpers', () => {
  it('extracts file IDs from common Google Drive URL formats', () => {
    const id = '1aBcDeFgHiJkLmNoPqRsTuVwXyZ012345';
    expect(extractGoogleDriveFileId(`https://drive.google.com/file/d/${id}/view?usp=sharing`)).toBe(id);
    expect(extractGoogleDriveFileId(`https://drive.google.com/open?id=${id}`)).toBe(id);
    expect(extractGoogleDriveFileId(`https://drive.google.com/uc?export=view&id=${id}`)).toBe(id);
    expect(extractGoogleDriveFileId(`https://drive.google.com/thumbnail?id=${id}&sz=w400`)).toBe(id);
    expect(extractGoogleDriveFileId(`https://lh3.googleusercontent.com/d/${id}=w400`)).toBe(id);
  });

  it('auto-converts Drive share links to direct lh3 image URLs', () => {
    const id = '1aBcDeFgHiJkLmNoPqRsTuVwXyZ012345';
    const res = normalizeSharedPhotoUrl(`https://drive.google.com/file/d/${id}/view?usp=drive_link`);
    expect(res.convertedFromDrive).toBe(true);
    expect(res.url).toBe(buildDriveDirectImageUrl(id));
    expect(res.url).toBe(`https://lh3.googleusercontent.com/d/${id}=w400`);
  });

  it('keeps non-Drive URLs unchanged and already-direct URLs unflagged', () => {
    const id = '1aBcDeFgHiJkLmNoPqRsTuVwXyZ012345';
    expect(normalizeSharedPhotoUrl('https://github.com/octocat.png')).toEqual({
      url: 'https://github.com/octocat.png',
      convertedFromDrive: false,
    });
    expect(normalizeSharedPhotoUrl(`https://lh3.googleusercontent.com/d/${id}=w400`)).toEqual({
      url: `https://lh3.googleusercontent.com/d/${id}=w400`,
      convertedFromDrive: false,
    });
  });
});
