import { describe, expect, it } from 'vitest';
import { generateVCard, parseVCards } from '@/services/vcard';

describe('vcard', () => {
  it('generates and parses a valid vCard 3.0', () => {
    const vcf = generateVCard({
      fullName: 'Fathima Nair',
      designation: 'UI/UX Designer',
      organisation: 'Studio North',
      phone: '+91 90000 11111',
      email: 'fathima@studio.design',
      location: 'Kochi, India',
      website: 'https://fathima.design',
      notes: 'Met at IEDC Summit; talked about design systems.',
      socialLinks: [
        { id: '1', platform: 'github', url: 'https://github.com/fathima', share: true },
      ],
    });

    expect(vcf).toContain('BEGIN:VCARD');
    expect(vcf).toContain('VERSION:3.0');
    expect(vcf).toContain('FN:Fathima Nair');
    expect(vcf).toContain('N:Nair;Fathima;;;');
    expect(vcf).toContain('ORG:Studio North');
    expect(vcf).toContain('TITLE:UI/UX Designer');
    expect(vcf).toContain('END:VCARD');

    const parsed = parseVCards(vcf);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].fullName).toBe('Fathima Nair');
    expect(parsed[0].designation).toBe('UI/UX Designer');
    expect(parsed[0].organisation).toBe('Studio North');
    expect(parsed[0].email).toBe('fathima@studio.design');
    expect(parsed[0].phone).toBe('+91 90000 11111');
    expect(parsed[0].website).toBe('https://fathima.design');
    expect(parsed[0].socialLinks[0].platform).toBe('github');
  });

  it('escapes special characters and ignores unsafe URLs', () => {
    const vcf = generateVCard({
      fullName: 'Rahul, Dev; Inc',
      notes: 'Line 1\nLine 2',
      website: 'javascript:alert(1)',
    });
    expect(vcf).toContain('FN:Rahul\\, Dev\\; Inc');
    expect(vcf).toContain('NOTE:Line 1\\nLine 2');
    expect(vcf).not.toContain('javascript:');
  });
});
