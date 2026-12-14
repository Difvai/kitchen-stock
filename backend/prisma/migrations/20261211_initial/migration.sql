-- CreateTable
CREATE TABLE "Product" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    CONSTRAINT "Product_unit_check" CHECK ("unit" IN ('g', 'ml', 'pcs'))
);

-- CreateTable
CREATE TABLE "Batch" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "productId" INTEGER NOT NULL,
    "receivedDate" TEXT NOT NULL,
    "expiryDate" TEXT NOT NULL,
    "quantityRemaining" INTEGER NOT NULL,
    CONSTRAINT "Batch_quantityRemaining_check" CHECK (typeof("quantityRemaining") = 'integer' AND "quantityRemaining" >= 0),
    CONSTRAINT "Batch_dates_check" CHECK (
        date("receivedDate", '+0 days') IS "receivedDate" AND
        date("expiryDate", '+0 days') IS "expiryDate" AND
        "expiryDate" >= "receivedDate"
    ),
    CONSTRAINT "Batch_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Dish" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "RecipeIngredient" (
    "dishId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "quantityPerPortion" INTEGER NOT NULL,

    PRIMARY KEY ("dishId", "productId"),
    CONSTRAINT "RecipeIngredient_quantityPerPortion_check" CHECK (typeof("quantityPerPortion") = 'integer' AND "quantityPerPortion" > 0),
    CONSTRAINT "RecipeIngredient_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "Dish" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "RecipeIngredient_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Operation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dishId" INTEGER,
    "portions" INTEGER,
    "reason" TEXT,
    "employeeId" INTEGER,
    CONSTRAINT "Operation_type_check" CHECK ("type" IN ('delivery', 'cook', 'writeoff')),
    CONSTRAINT "Operation_cook_fields_check" CHECK (
        ("type" = 'cook' AND "dishId" IS NOT NULL AND typeof("portions") = 'integer' AND "portions" > 0) OR
        ("type" <> 'cook' AND "dishId" IS NULL AND "portions" IS NULL)
    ),
    CONSTRAINT "Operation_writeoff_reason_check" CHECK (
        ("type" = 'writeoff' AND "reason" IS NOT NULL AND length(trim("reason")) > 0) OR
        ("type" <> 'writeoff' AND "reason" IS NULL)
    ),
    CONSTRAINT "Operation_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "Dish" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Operation_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "operationId" INTEGER NOT NULL,
    "batchId" INTEGER NOT NULL,
    "quantityChange" INTEGER NOT NULL,
    CONSTRAINT "StockMovement_quantityChange_check" CHECK (typeof("quantityChange") = 'integer' AND "quantityChange" <> 0),
    CONSTRAINT "StockMovement_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "StockMovement_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "Batch" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Employee" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "avatarKey" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Employee_name_check" CHECK (length(trim("name")) > 0),
    CONSTRAINT "Employee_isActive_check" CHECK ("isActive" IN (0, 1))
);

-- CreateIndex
CREATE INDEX "Batch_productId_expiryDate_idx" ON "Batch"("productId", "expiryDate");

-- CreateIndex
CREATE INDEX "Operation_employeeId_idx" ON "Operation"("employeeId");

-- CreateIndex
CREATE INDEX "StockMovement_operationId_idx" ON "StockMovement"("operationId");
