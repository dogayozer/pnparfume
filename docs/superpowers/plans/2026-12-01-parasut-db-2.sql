-- Paraşüt fatura geri bildirimi: yalnız EKLEME.
ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "parasutInvoiceNo" TEXT,
  ADD COLUMN IF NOT EXISTS "parasutIssuedAt" TIMESTAMP(3);
