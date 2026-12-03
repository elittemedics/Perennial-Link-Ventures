ALTER TABLE "User"
ADD COLUMN "payoutMethod" TEXT,
ADD COLUMN "payoutProvider" TEXT,
ADD COLUMN "payoutRecipientCode" TEXT,
ADD COLUMN "payoutAccountName" TEXT,
ADD COLUMN "payoutAccountLast4" TEXT,
ADD COLUMN "payoutBankName" TEXT,
ADD COLUMN "defaultDeliveryRecipient" TEXT,
ADD COLUMN "defaultDeliveryPhone" TEXT,
ADD COLUMN "defaultDeliveryRegion" TEXT,
ADD COLUMN "defaultDeliveryDistrict" TEXT,
ADD COLUMN "defaultDeliveryTown" TEXT,
ADD COLUMN "defaultDeliveryAddress" TEXT;

ALTER TABLE "CommerceOrder"
ADD COLUMN "deliveryDistrict" TEXT,
ADD COLUMN "deliveryTown" TEXT;

CREATE TABLE "CommercePayout" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "orderId" UUID NOT NULL,
    "sellerId" UUID NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "reference" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "transferCode" TEXT,
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommercePayout_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CommercePayout_reference_key" ON "CommercePayout"("reference");
CREATE UNIQUE INDEX "CommercePayout_orderId_sellerId_key" ON "CommercePayout"("orderId", "sellerId");
CREATE INDEX "CommercePayout_sellerId_status_idx" ON "CommercePayout"("sellerId", "status");
CREATE INDEX "CommercePayout_orderId_idx" ON "CommercePayout"("orderId");

ALTER TABLE "CommercePayout" ADD CONSTRAINT "CommercePayout_orderId_fkey"
FOREIGN KEY ("orderId") REFERENCES "CommerceOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommercePayout" ADD CONSTRAINT "CommercePayout_sellerId_fkey"
FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
