CREATE TYPE "OrderStatus" AS ENUM ('PENDING_PAYMENT', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED');
CREATE TYPE "DeliveryStatus" AS ENUM ('PROCESSING', 'SHIPPED', 'DELIVERED');
ALTER TABLE "BusinessProduct" ADD COLUMN "deliveryFee" DOUBLE PRECISION NOT NULL DEFAULT 0;
CREATE TABLE "CommerceOrder" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "orderNumber" TEXT NOT NULL, "buyerId" UUID NOT NULL,
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT', "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "paymentMethod" TEXT NOT NULL, "deliveryMethod" TEXT NOT NULL DEFAULT 'DELIVERY', "paymentReference" TEXT,
  "amount" DOUBLE PRECISION NOT NULL, "currency" TEXT NOT NULL DEFAULT 'GHS', "recipientName" TEXT NOT NULL,
  "recipientPhone" TEXT NOT NULL, "deliveryAddress" TEXT NOT NULL, "deliveryCity" TEXT NOT NULL,
  "deliveryRegion" TEXT, "buyerNote" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "CommerceOrder_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CommerceOrder_orderNumber_key" ON "CommerceOrder"("orderNumber");
CREATE UNIQUE INDEX "CommerceOrder_paymentReference_key" ON "CommerceOrder"("paymentReference");
CREATE INDEX "CommerceOrder_buyerId_createdAt_idx" ON "CommerceOrder"("buyerId", "createdAt");
CREATE INDEX "CommerceOrder_status_idx" ON "CommerceOrder"("status");
CREATE INDEX "CommerceOrder_paymentStatus_idx" ON "CommerceOrder"("paymentStatus");
ALTER TABLE "CommerceOrder" ADD CONSTRAINT "CommerceOrder_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "CommerceOrderItem" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "orderId" UUID NOT NULL, "productId" UUID NOT NULL,
  "sellerId" UUID NOT NULL, "title" TEXT NOT NULL, "image" TEXT, "quantity" INTEGER NOT NULL,
  "unitPrice" DOUBLE PRECISION NOT NULL, "deliveryFee" DOUBLE PRECISION NOT NULL DEFAULT 0, "deliveryStatus" "DeliveryStatus" NOT NULL DEFAULT 'PROCESSING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "CommerceOrderItem_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CommerceOrderItem_sellerId_deliveryStatus_idx" ON "CommerceOrderItem"("sellerId", "deliveryStatus");
CREATE INDEX "CommerceOrderItem_productId_idx" ON "CommerceOrderItem"("productId");
ALTER TABLE "CommerceOrderItem" ADD CONSTRAINT "CommerceOrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "CommerceOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommerceOrderItem" ADD CONSTRAINT "CommerceOrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "BusinessProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommerceOrderItem" ADD CONSTRAINT "CommerceOrderItem_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "ProductReview" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "orderItemId" UUID NOT NULL, "productId" UUID NOT NULL,
  "userId" UUID NOT NULL, "rating" INTEGER NOT NULL, "comment" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "ProductReview_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ProductReview_orderItemId_key" ON "ProductReview"("orderItemId");
CREATE INDEX "ProductReview_productId_createdAt_idx" ON "ProductReview"("productId", "createdAt");
CREATE INDEX "ProductReview_userId_idx" ON "ProductReview"("userId");
ALTER TABLE "ProductReview" ADD CONSTRAINT "ProductReview_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "CommerceOrderItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductReview" ADD CONSTRAINT "ProductReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "BusinessProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductReview" ADD CONSTRAINT "ProductReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
