import { RECEIPT_MIME_TYPES } from '@provision/shared';

export type ReceiptMime = (typeof RECEIPT_MIME_TYPES)[number];

const EXTENSIONS: Record<ReceiptMime, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

const SIGNATURES: readonly { mime: ReceiptMime; bytes: readonly number[] }[] = [
  { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] }, // %PDF-
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
];

/**
 * Detects the real type of a receipt from its first bytes, ignoring the name and the
 * declared content type, which the client controls.
 * Business rule: only PDF, JPG and PNG are accepted. Returns null for anything else.
 */
export function detectReceiptType(content: Uint8Array): ReceiptMime | null {
  const match = SIGNATURES.find(({ bytes }) => bytes.every((byte, i) => content[i] === byte));
  return match?.mime ?? null;
}

/** File extension (without dot) for an accepted receipt type. */
export function extensionFor(mime: ReceiptMime): string {
  return EXTENSIONS[mime];
}
