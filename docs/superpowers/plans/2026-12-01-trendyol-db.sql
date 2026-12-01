-- Trendyol Siparişleri: yalnız EKLEME (hiçbir tablo/sütun silinmez, mevcut veri değişmez).
ALTER TABLE "MarketplaceOrder"
  ADD COLUMN IF NOT EXISTS "orderNumber" TEXT,
  ADD COLUMN IF NOT EXISTS "orderDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "cargoProviderName" TEXT,
  ADD COLUMN IF NOT EXISTS "customerEmail" TEXT,
  ADD COLUMN IF NOT EXISTS "customerPhone" TEXT,
  ADD COLUMN IF NOT EXISTS "shipmentAddress" JSONB,
  ADD COLUMN IF NOT EXISTS "lines" JSONB,
  ADD COLUMN IF NOT EXISTS "invoiceInfo" JSONB,
  ADD COLUMN IF NOT EXISTS "isCommercial" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "packageStatus" TEXT,
  ADD COLUMN IF NOT EXISTS "parasutInvoiceId" TEXT,
  ADD COLUMN IF NOT EXISTS "parasutStatus" TEXT,
  ADD COLUMN IF NOT EXISTS "parasutError" TEXT,
  ADD COLUMN IF NOT EXISTS "parasutAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "parasutInvoiceNo" TEXT,
  ADD COLUMN IF NOT EXISTS "parasutIssuedAt" TIMESTAMP(3);
