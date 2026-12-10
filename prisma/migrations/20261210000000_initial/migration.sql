-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Wallet" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Wallet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftCard" (
    "id" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "retailer" TEXT NOT NULL,
    "cardNumber" TEXT NOT NULL,
    "pin" TEXT,
    "faceValueCents" INTEGER NOT NULL,
    "purchasePriceCents" INTEGER,
    "balanceCents" INTEGER,
    "expiresAt" TIMESTAMP(3),
    "barcodeImage" BYTEA NOT NULL,
    "barcodeMimeType" TEXT NOT NULL DEFAULT 'image/png',
    "sourceFileName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GiftCard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Wallet_slug_key" ON "Wallet"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "GiftCard_walletId_retailer_cardNumber_key"
ON "GiftCard"("walletId", "retailer", "cardNumber");

-- CreateIndex
CREATE INDEX "GiftCard_walletId_balanceCents_idx"
ON "GiftCard"("walletId", "balanceCents");

-- AddForeignKey
ALTER TABLE "GiftCard" ADD CONSTRAINT "GiftCard_walletId_fkey"
FOREIGN KEY ("walletId") REFERENCES "Wallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
