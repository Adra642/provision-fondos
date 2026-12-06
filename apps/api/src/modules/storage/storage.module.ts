import { Module } from '@nestjs/common';
import { ReceiptStorage, SupabaseReceiptStorage } from './receipt-storage';

/** Provides the receipt store; tests replace `ReceiptStorage` with an in-memory fake. */
@Module({
  providers: [{ provide: ReceiptStorage, useFactory: () => new SupabaseReceiptStorage() }],
  exports: [ReceiptStorage],
})
export class StorageModule {}
