-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Material" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sku" TEXT NOT NULL,
    "name" TEXT,
    "category" TEXT,
    "kind" TEXT,
    "color" TEXT,
    "size" TEXT,
    "unit" TEXT NOT NULL DEFAULT 'шт',
    "stockQty" DECIMAL NOT NULL DEFAULT 0,
    "avgCost" DECIMAL NOT NULL DEFAULT 0,
    "notes" TEXT,
    "photoUrl" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Material" ("avgCost", "category", "color", "createdAt", "id", "isArchived", "kind", "name", "notes", "photoUrl", "size", "sku", "stockQty", "unit", "updatedAt") SELECT "avgCost", "category", "color", "createdAt", "id", "isArchived", "kind", "name", "notes", "photoUrl", "size", "sku", "stockQty", "unit", "updatedAt" FROM "Material";
DROP TABLE "Material";
ALTER TABLE "new_Material" RENAME TO "Material";
CREATE UNIQUE INDEX "Material_sku_key" ON "Material"("sku");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
