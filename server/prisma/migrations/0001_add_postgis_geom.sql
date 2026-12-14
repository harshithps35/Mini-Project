-- PostGIS extension and Geometry column on Property
CREATE EXTENSION IF NOT EXISTS postgis;

-- Add generated geometry column for Property table
ALTER TABLE "Property"
  ADD COLUMN IF NOT EXISTS geom geometry(Point, 4326)
  GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude::float8, latitude::float8), 4326)) STORED;

-- Spatial index on Property geom
CREATE INDEX IF NOT EXISTS property_geom_gix ON "Property" USING GIST (geom);

-- Enforce one open report per buyer per property
CREATE UNIQUE INDEX IF NOT EXISTS buyer_report_one_open
  ON "BuyerReport" ("propertyId", "reporterId")
  WHERE status IN ('SUBMITTED', 'UNDER_INVESTIGATION', 'REVERIFICATION_TRIGGERED');
