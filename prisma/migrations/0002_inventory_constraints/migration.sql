-- Enforce single OWN inventory row per variant even when partnerId is NULL
CREATE UNIQUE INDEX IF NOT EXISTS "Inventory_own_variant_unique"
  ON "Inventory" ("variantId")
  WHERE "sourceType" = 'OWN';

-- Enforce non-negative available and reserved stock counts
ALTER TABLE "Inventory"
  ADD CONSTRAINT "Inventory_qty_non_negative"
  CHECK ("availableQty" >= 0 AND "reservedQty" >= 0 AND "reservedQty" <= "availableQty");

-- Enforce strict separation between OWN and PARTNER inventory rows
ALTER TABLE "Inventory"
  ADD CONSTRAINT "Inventory_source_partner_consistency"
  CHECK (
    ("sourceType" = 'OWN' AND "partnerId" IS NULL)
    OR ("sourceType" = 'PARTNER' AND "partnerId" IS NOT NULL)
  );
