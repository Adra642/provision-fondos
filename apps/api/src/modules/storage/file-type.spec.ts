import { describe, expect, it } from 'vitest';
import { detectReceiptType, extensionFor } from './file-type';

const bytes = (...values: number[]) => Uint8Array.from(values);

describe('detectReceiptType', () => {
  it('recognises PDF, PNG and JPEG by their signature', () => {
    expect(detectReceiptType(Buffer.from('%PDF-1.7 rest'))).toBe('application/pdf');
    expect(detectReceiptType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe(
      'image/png',
    );
    expect(detectReceiptType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg');
  });

  it('rejects other content even when it is named like a receipt', () => {
    expect(detectReceiptType(Buffer.from('<html>%PDF-</html>'))).toBeNull();
    expect(detectReceiptType(Buffer.from('MZ\x90\x00 an executable'))).toBeNull();
    expect(detectReceiptType(bytes(0x89, 0x50, 0x4e, 0x47))).toBeNull();
    expect(detectReceiptType(new Uint8Array())).toBeNull();
  });

  it('maps each accepted type to a file extension', () => {
    expect(extensionFor('application/pdf')).toBe('pdf');
    expect(extensionFor('image/jpeg')).toBe('jpg');
    expect(extensionFor('image/png')).toBe('png');
  });
});
