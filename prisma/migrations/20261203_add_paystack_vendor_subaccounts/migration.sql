ALTER TABLE "Business"
ADD COLUMN "paystackSubaccountCode" TEXT;

CREATE INDEX "Business_paystackSubaccountCode_idx"
ON "Business"("paystackSubaccountCode");
