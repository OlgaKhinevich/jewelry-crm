-- CreateTable
CREATE TABLE "Sale" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "number" TEXT NOT NULL,
    "saleDate" DATETIME NOT NULL,
    "customerName" TEXT,
    "channel" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "discountAmount" DECIMAL NOT NULL DEFAULT 0,
    "shippingCharged" DECIMAL NOT NULL DEFAULT 0,
    "shippingPaid" DECIMAL NOT NULL DEFAULT 0,
    "platformFee" DECIMAL NOT NULL DEFAULT 0,
    "otherExpenses" DECIMAL NOT NULL DEFAULT 0,
    "totalRevenue" DECIMAL NOT NULL DEFAULT 0,
    "totalCost" DECIMAL NOT NULL DEFAULT 0,
    "profit" DECIMAL NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "SaleItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "saleId" INTEGER NOT NULL,
    "productId" INTEGER,
    "nameSnapshot" TEXT NOT NULL,
    "skuSnapshot" TEXT,
    "qty" DECIMAL NOT NULL DEFAULT 1,
    "salePrice" DECIMAL NOT NULL DEFAULT 0,
    "costPriceSnapshot" DECIMAL NOT NULL DEFAULT 0,
    "lineRevenue" DECIMAL NOT NULL DEFAULT 0,
    "lineCost" DECIMAL NOT NULL DEFAULT 0,
    "lineProfit" DECIMAL NOT NULL DEFAULT 0,
    CONSTRAINT "SaleItem_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SaleItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Sale_number_key" ON "Sale"("number");
