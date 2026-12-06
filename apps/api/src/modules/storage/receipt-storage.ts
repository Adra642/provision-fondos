import { Injectable } from '@nestjs/common';

/** Seconds a download link stays valid. */
export const SIGNED_URL_SECONDS = 60;

/**
 * Private store for receipts. The bucket is never public: files are read only through
 * short-lived signed links the API hands out after checking the caller's scope.
 */
export abstract class ReceiptStorage {
  /** Stores the file at the path. Errors: rejects when the store is unreachable. */
  abstract upload(path: string, content: Uint8Array, contentType: string): Promise<void>;
  /** Signed link valid for `SIGNED_URL_SECONDS`. */
  abstract signedUrl(path: string): Promise<string>;
  /** Deletes the file; a file that is already gone is not an error. */
  abstract remove(path: string): Promise<void>;
}

/** Receipts in a private Supabase Storage bucket, through its REST API and the secret key. */
@Injectable()
export class SupabaseReceiptStorage extends ReceiptStorage {
  private readonly baseUrl: string;
  private readonly secretKey: string;

  constructor(
    baseUrl = process.env.SUPABASE_URL ?? '',
    secretKey = process.env.SUPABASE_SECRET_KEY ?? '',
    private readonly bucket = process.env.RECEIPTS_BUCKET ?? 'justificantes',
  ) {
    super();
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.secretKey = secretKey;
  }

  async upload(path: string, content: Uint8Array, contentType: string): Promise<void> {
    const response = await fetch(this.objectUrl(path), {
      method: 'POST',
      headers: { ...this.auth(), 'Content-Type': contentType },
      body: Buffer.from(content),
    });
    await this.assertOk(response, 'upload');
  }

  async signedUrl(path: string): Promise<string> {
    const response = await fetch(`${this.baseUrl}/storage/v1/object/sign/${this.bucket}/${path}`, {
      method: 'POST',
      headers: { ...this.auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: SIGNED_URL_SECONDS }),
    });
    await this.assertOk(response, 'sign');
    const body = (await response.json()) as { signedURL: string };
    return `${this.baseUrl}/storage/v1${body.signedURL}`;
  }

  async remove(path: string): Promise<void> {
    const response = await fetch(this.objectUrl(path), {
      method: 'DELETE',
      headers: this.auth(),
    });
    if (response.status !== 404) await this.assertOk(response, 'remove');
  }

  private objectUrl(path: string): string {
    return `${this.baseUrl}/storage/v1/object/${this.bucket}/${path}`;
  }

  private auth(): Record<string, string> {
    return { apikey: this.secretKey, Authorization: `Bearer ${this.secretKey}` };
  }

  private async assertOk(response: Response, operation: string): Promise<void> {
    if (response.ok) return;
    throw new Error(`Receipt storage ${operation} failed with status ${response.status}`);
  }
}
