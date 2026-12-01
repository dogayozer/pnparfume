-- Paraşüt taslak fatura: yalnız EKLEME (hiçbir tablo/sütun silinmez, mevcut veri değişmez).
ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "parasutInvoiceId" TEXT,
  ADD COLUMN IF NOT EXISTS "parasutStatus" TEXT,
  ADD COLUMN IF NOT EXISTS "parasutError" TEXT,
  ADD COLUMN IF NOT EXISTS "parasutAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "ParasutAuth" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "refreshTokenEnc" TEXT,
    "accessTokenEnc" TEXT,
    "accessExpiresAt" TIMESTAMP(3),
    "pendingState" TEXT,
    "pendingVerifier" TEXT,
    "pendingAt" TIMESTAMP(3),
    "connectedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ParasutAuth_pkey" PRIMARY KEY ("id")
);
