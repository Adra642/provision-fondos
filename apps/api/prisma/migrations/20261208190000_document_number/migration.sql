-- Every settlement document has a number. Rows that already exist are test data:
-- they receive a generated, readable and unique one.
ALTER TABLE "liquidacion_provision_fondos_detalle" ADD COLUMN "num_documento" VARCHAR(30);

UPDATE "liquidacion_provision_fondos_detalle"
SET "num_documento" = 'DOC-' || "id_liquidacion_provision_fondos" || '-' || "id_liquidacion_provision_fondos_detalle";

ALTER TABLE "liquidacion_provision_fondos_detalle" ALTER COLUMN "num_documento" SET NOT NULL;
