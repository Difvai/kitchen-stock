CREATE TABLE "PlannedDelivery" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "supplier" TEXT NOT NULL,
    "routeKey" TEXT NOT NULL,
    "arrivesAt" DATETIME NOT NULL,
    "delayed" BOOLEAN NOT NULL DEFAULT false,
    "acceptedAt" DATETIME
);

CREATE TABLE "PlannedDeliveryItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "plannedDeliveryId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "expiryDate" TEXT NOT NULL,
    FOREIGN KEY ("plannedDeliveryId") REFERENCES "PlannedDelivery" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "PlannedDelivery_acceptedAt_arrivesAt_idx" ON "PlannedDelivery"("acceptedAt", "arrivesAt");
CREATE UNIQUE INDEX "PlannedDeliveryItem_plannedDeliveryId_productId_key" ON "PlannedDeliveryItem"("plannedDeliveryId", "productId");

CREATE TABLE "DemoShiftInvitation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cookKey" TEXT NOT NULL,
    "workDate" TEXT NOT NULL,
    "startHour" INTEGER NOT NULL,
    "endHour" INTEGER NOT NULL,
    "cost" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "DemoShiftInvitation_cookKey_workDate_idx" ON "DemoShiftInvitation"("cookKey", "workDate");
