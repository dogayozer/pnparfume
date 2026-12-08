CREATE TABLE IF NOT EXISTS "DealerApplication" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "country" TEXT NOT NULL,
  "sector" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "about" TEXT NOT NULL,
  "activatedAt" TIMESTAMP(3),
  "customerId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DealerApplication_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "DealerApplication_email_createdAt_idx" ON "DealerApplication" ("email", "createdAt");
