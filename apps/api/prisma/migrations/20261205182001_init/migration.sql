-- CreateTable
CREATE TABLE "persona" (
    "id_usuario" SERIAL NOT NULL,
    "tdi_persona" INTEGER,
    "ndi_persona" TEXT,
    "nom_persona" TEXT,
    "ap1_persona" TEXT,
    "ap2_persona" TEXT,
    "id_departamento" INTEGER,
    "email_persona" TEXT NOT NULL,
    "est_persona" INTEGER NOT NULL DEFAULT 0,
    "auth_user_id" UUID,
    "es_admin" BOOLEAN NOT NULL DEFAULT false,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_modificacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "persona_pkey" PRIMARY KEY ("id_usuario")
);

-- CreateTable
CREATE TABLE "departamento" (
    "id_departamento" SERIAL NOT NULL,
    "nom_departamento" TEXT NOT NULL,
    "id_persona" INTEGER,

    CONSTRAINT "departamento_pkey" PRIMARY KEY ("id_departamento")
);

-- CreateTable
CREATE TABLE "desglose_presupuestario" (
    "id_desglose_presupuestario" SERIAL NOT NULL,
    "nom_desglose_presupuesto" TEXT NOT NULL,

    CONSTRAINT "desglose_presupuestario_pkey" PRIMARY KEY ("id_desglose_presupuestario")
);

-- CreateTable
CREATE TABLE "lineas_presupuestarias" (
    "id_desglose_presupuestario" INTEGER NOT NULL,
    "id_linea_presupuestaria" INTEGER NOT NULL,
    "nom_linea_presupuestaria" TEXT NOT NULL,

    CONSTRAINT "lineas_presupuestarias_pkey" PRIMARY KEY ("id_desglose_presupuestario","id_linea_presupuestaria")
);

-- CreateTable
CREATE TABLE "departamento_presupuesto" (
    "num_periodo" INTEGER NOT NULL,
    "id_departamento" INTEGER NOT NULL,
    "id_desglose_presupuestario" INTEGER NOT NULL,
    "est_departamento_presupuesto" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "departamento_presupuesto_pkey" PRIMARY KEY ("num_periodo","id_departamento","id_desglose_presupuestario")
);

-- CreateTable
CREATE TABLE "departamento_lineas_presupuestaria" (
    "num_periodo" INTEGER NOT NULL,
    "id_departamento" INTEGER NOT NULL,
    "id_desglose_presupuestario" INTEGER NOT NULL,
    "id_linea_presupuestaria" INTEGER NOT NULL,
    "imp_desglose_presupuestario" DECIMAL(12,2) NOT NULL,
    "imp_ampliacion" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "imp_utilizado" DECIMAL(12,2) NOT NULL DEFAULT 0,

    CONSTRAINT "departamento_lineas_presupuestaria_pkey" PRIMARY KEY ("num_periodo","id_departamento","id_desglose_presupuestario","id_linea_presupuestaria")
);

-- CreateTable
CREATE TABLE "tipo_documento" (
    "id_tipo_documento" INTEGER NOT NULL,
    "nom_tipo_documento" TEXT NOT NULL,
    "flg_iva" BOOLEAN NOT NULL,
    "es_devolucion" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tipo_documento_pkey" PRIMARY KEY ("id_tipo_documento")
);

-- CreateTable
CREATE TABLE "tipo_gasto" (
    "id_tipo_gasto" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "cuenta_contable" TEXT NOT NULL,
    "descripcion_defecto" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tipo_gasto_pkey" PRIMARY KEY ("id_tipo_gasto")
);

-- CreateTable
CREATE TABLE "solicitud_provision_fondos" (
    "id_solicitud_provision_fondos" SERIAL NOT NULL,
    "nom_solicitud_provision_fondos" TEXT NOT NULL,
    "des_solicitud_provision_fondos" TEXT NOT NULL,
    "fecha_solicitud_provision" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "est_solicitud_provision_fondos" INTEGER NOT NULL DEFAULT 0,
    "importe" DECIMAL(12,2) NOT NULL,
    "id_solicitante" INTEGER NOT NULL,
    "id_desglose_presupuestario" INTEGER NOT NULL,
    "id_linea_presupuestaria" INTEGER NOT NULL,
    "fecha_necesidad" DATE NOT NULL,
    "dias_gasto" INTEGER NOT NULL,
    "fecha_entrega" DATE,
    "fecha_max_gasto" DATE,
    "fecha_max_liquidacion" DATE,
    "id_aprobador" INTEGER,
    "fecha_aprobacion" TIMESTAMP(3),
    "id_autorizador" INTEGER,
    "fecha_autorizacion" TIMESTAMP(3),
    "id_pagador" INTEGER,
    "fecha_entrega_fondos" TIMESTAMP(3),
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_modificacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "solicitud_provision_fondos_pkey" PRIMARY KEY ("id_solicitud_provision_fondos")
);

-- CreateTable
CREATE TABLE "liquidacion_provision_fondos" (
    "id_liquidacion_provision_fondos" SERIAL NOT NULL,
    "id_solicitud_provision_fondos" INTEGER NOT NULL,
    "fecha_liquidacion_provision_fondos" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "est_liquidacion_provision_fondos" INTEGER NOT NULL DEFAULT 0,
    "id_creador" INTEGER NOT NULL,
    "id_aprobador" INTEGER,
    "fecha_aprobacion" TIMESTAMP(3),
    "id_autorizador" INTEGER,
    "fecha_autorizacion" TIMESTAMP(3),
    "origen_observacion" TEXT,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_modificacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "liquidacion_provision_fondos_pkey" PRIMARY KEY ("id_liquidacion_provision_fondos")
);

-- CreateTable
CREATE TABLE "liquidacion_provision_fondos_detalle" (
    "id_liquidacion_provision_fondos" INTEGER NOT NULL,
    "id_liquidacion_provision_fondos_detalle" INTEGER NOT NULL,
    "id_tipo_documento" INTEGER NOT NULL,
    "fecha_documento" DATE NOT NULL,
    "importe_total_documento" DECIMAL(12,2) NOT NULL,
    "iva_documento" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "num_periodo" INTEGER,
    "id_departamento" INTEGER,
    "id_desglose_presupuestario" INTEGER,
    "id_linea_presupuestaria" INTEGER,
    "est_liquidacion_provision_fondos_detalle" INTEGER NOT NULL DEFAULT 0,
    "id_tipo_gasto" INTEGER,
    "descripcion" TEXT,
    "ruta_justificante" TEXT,

    CONSTRAINT "liquidacion_provision_fondos_detalle_pkey" PRIMARY KEY ("id_liquidacion_provision_fondos","id_liquidacion_provision_fondos_detalle")
);

-- CreateTable
CREATE TABLE "observacion" (
    "id" SERIAL NOT NULL,
    "entidad" TEXT NOT NULL,
    "id_entidad" INTEGER NOT NULL,
    "id_autor" INTEGER NOT NULL,
    "texto" TEXT NOT NULL,
    "respuesta" TEXT,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "observacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historial_estado" (
    "id" SERIAL NOT NULL,
    "entidad" TEXT NOT NULL,
    "id_entidad" INTEGER NOT NULL,
    "estado_anterior" INTEGER,
    "estado_nuevo" INTEGER NOT NULL,
    "id_actor" INTEGER NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historial_estado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asiento_contable" (
    "id" SERIAL NOT NULL,
    "id_liquidacion_provision_fondos" INTEGER NOT NULL,
    "cuenta" TEXT NOT NULL,
    "debe" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "haber" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "asiento_contable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ajuste_liquidacion" (
    "id" SERIAL NOT NULL,
    "id_liquidacion_provision_fondos" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "importe" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "ajuste_liquidacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parametro" (
    "clave" TEXT NOT NULL,
    "valor" TEXT NOT NULL,

    CONSTRAINT "parametro_pkey" PRIMARY KEY ("clave")
);

-- CreateIndex
CREATE UNIQUE INDEX "persona_auth_user_id_key" ON "persona"("auth_user_id");

-- CreateIndex
CREATE INDEX "persona_id_departamento_idx" ON "persona"("id_departamento");

-- CreateIndex
CREATE INDEX "persona_email_persona_idx" ON "persona"("email_persona");

-- CreateIndex
CREATE UNIQUE INDEX "departamento_nom_departamento_key" ON "departamento"("nom_departamento");

-- CreateIndex
CREATE UNIQUE INDEX "departamento_id_persona_key" ON "departamento"("id_persona");

-- CreateIndex
CREATE INDEX "solicitud_provision_fondos_id_solicitante_idx" ON "solicitud_provision_fondos"("id_solicitante");

-- CreateIndex
CREATE INDEX "solicitud_provision_fondos_est_solicitud_provision_fondos_idx" ON "solicitud_provision_fondos"("est_solicitud_provision_fondos");

-- CreateIndex
CREATE INDEX "liquidacion_provision_fondos_id_solicitud_provision_fondos_idx" ON "liquidacion_provision_fondos"("id_solicitud_provision_fondos");

-- CreateIndex
CREATE INDEX "liquidacion_provision_fondos_est_liquidacion_provision_fond_idx" ON "liquidacion_provision_fondos"("est_liquidacion_provision_fondos");

-- CreateIndex
CREATE INDEX "observacion_entidad_id_entidad_idx" ON "observacion"("entidad", "id_entidad");

-- CreateIndex
CREATE INDEX "historial_estado_entidad_id_entidad_idx" ON "historial_estado"("entidad", "id_entidad");

-- CreateIndex
CREATE INDEX "asiento_contable_id_liquidacion_provision_fondos_idx" ON "asiento_contable"("id_liquidacion_provision_fondos");

-- CreateIndex
CREATE UNIQUE INDEX "ajuste_liquidacion_id_liquidacion_provision_fondos_key" ON "ajuste_liquidacion"("id_liquidacion_provision_fondos");

-- AddForeignKey
ALTER TABLE "persona" ADD CONSTRAINT "persona_id_departamento_fkey" FOREIGN KEY ("id_departamento") REFERENCES "departamento"("id_departamento") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "departamento" ADD CONSTRAINT "departamento_id_persona_fkey" FOREIGN KEY ("id_persona") REFERENCES "persona"("id_usuario") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lineas_presupuestarias" ADD CONSTRAINT "lineas_presupuestarias_id_desglose_presupuestario_fkey" FOREIGN KEY ("id_desglose_presupuestario") REFERENCES "desglose_presupuestario"("id_desglose_presupuestario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "departamento_presupuesto" ADD CONSTRAINT "departamento_presupuesto_id_departamento_fkey" FOREIGN KEY ("id_departamento") REFERENCES "departamento"("id_departamento") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "departamento_presupuesto" ADD CONSTRAINT "departamento_presupuesto_id_desglose_presupuestario_fkey" FOREIGN KEY ("id_desglose_presupuestario") REFERENCES "desglose_presupuestario"("id_desglose_presupuestario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "departamento_lineas_presupuestaria" ADD CONSTRAINT "departamento_lineas_presupuestaria_num_periodo_id_departam_fkey" FOREIGN KEY ("num_periodo", "id_departamento", "id_desglose_presupuestario") REFERENCES "departamento_presupuesto"("num_periodo", "id_departamento", "id_desglose_presupuestario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "departamento_lineas_presupuestaria" ADD CONSTRAINT "departamento_lineas_presupuestaria_id_desglose_presupuesta_fkey" FOREIGN KEY ("id_desglose_presupuestario", "id_linea_presupuestaria") REFERENCES "lineas_presupuestarias"("id_desglose_presupuestario", "id_linea_presupuestaria") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitud_provision_fondos" ADD CONSTRAINT "solicitud_provision_fondos_id_solicitante_fkey" FOREIGN KEY ("id_solicitante") REFERENCES "persona"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitud_provision_fondos" ADD CONSTRAINT "solicitud_provision_fondos_id_desglose_presupuestario_id_l_fkey" FOREIGN KEY ("id_desglose_presupuestario", "id_linea_presupuestaria") REFERENCES "lineas_presupuestarias"("id_desglose_presupuestario", "id_linea_presupuestaria") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "liquidacion_provision_fondos" ADD CONSTRAINT "liquidacion_provision_fondos_id_solicitud_provision_fondos_fkey" FOREIGN KEY ("id_solicitud_provision_fondos") REFERENCES "solicitud_provision_fondos"("id_solicitud_provision_fondos") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "liquidacion_provision_fondos" ADD CONSTRAINT "liquidacion_provision_fondos_id_creador_fkey" FOREIGN KEY ("id_creador") REFERENCES "persona"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "liquidacion_provision_fondos_detalle" ADD CONSTRAINT "liquidacion_provision_fondos_detalle_id_liquidacion_provis_fkey" FOREIGN KEY ("id_liquidacion_provision_fondos") REFERENCES "liquidacion_provision_fondos"("id_liquidacion_provision_fondos") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "liquidacion_provision_fondos_detalle" ADD CONSTRAINT "liquidacion_provision_fondos_detalle_id_tipo_documento_fkey" FOREIGN KEY ("id_tipo_documento") REFERENCES "tipo_documento"("id_tipo_documento") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "liquidacion_provision_fondos_detalle" ADD CONSTRAINT "liquidacion_provision_fondos_detalle_id_tipo_gasto_fkey" FOREIGN KEY ("id_tipo_gasto") REFERENCES "tipo_gasto"("id_tipo_gasto") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "liquidacion_provision_fondos_detalle" ADD CONSTRAINT "liquidacion_provision_fondos_detalle_num_periodo_id_depart_fkey" FOREIGN KEY ("num_periodo", "id_departamento", "id_desglose_presupuestario", "id_linea_presupuestaria") REFERENCES "departamento_lineas_presupuestaria"("num_periodo", "id_departamento", "id_desglose_presupuestario", "id_linea_presupuestaria") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asiento_contable" ADD CONSTRAINT "asiento_contable_id_liquidacion_provision_fondos_fkey" FOREIGN KEY ("id_liquidacion_provision_fondos") REFERENCES "liquidacion_provision_fondos"("id_liquidacion_provision_fondos") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ajuste_liquidacion" ADD CONSTRAINT "ajuste_liquidacion_id_liquidacion_provision_fondos_fkey" FOREIGN KEY ("id_liquidacion_provision_fondos") REFERENCES "liquidacion_provision_fondos"("id_liquidacion_provision_fondos") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------
-- Hand-written additions (not generated by Prisma)
-- ---------------------------------------------------------------

-- Row level security on every table, without policies: the public Supabase key
-- cannot read or write anything through the Data API. The API connects as the
-- table owner, which bypasses RLS.
ALTER TABLE "persona" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "departamento" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "desglose_presupuestario" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "lineas_presupuestarias" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "departamento_presupuesto" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "departamento_lineas_presupuestaria" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tipo_documento" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tipo_gasto" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "solicitud_provision_fondos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "liquidacion_provision_fondos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "liquidacion_provision_fondos_detalle" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "observacion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "historial_estado" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "asiento_contable" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ajuste_liquidacion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "parametro" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "_prisma_migrations" ENABLE ROW LEVEL SECURITY;

-- Email is unique among active people (est_persona = 0); a re-hire creates a new person.
CREATE UNIQUE INDEX "persona_email_activo_key" ON "persona" (lower("email_persona")) WHERE "est_persona" = 0;

-- A request has at most one settlement that is not rejected (est = 4).
CREATE UNIQUE INDEX "liquidacion_una_activa_por_solicitud" ON "liquidacion_provision_fondos" ("id_solicitud_provision_fondos") WHERE "est_liquidacion_provision_fondos" <> 4;

-- Amount and status checks.
ALTER TABLE "solicitud_provision_fondos" ADD CONSTRAINT "solicitud_importe_positivo" CHECK ("importe" > 0 AND "importe" = trunc("importe"));
ALTER TABLE "solicitud_provision_fondos" ADD CONSTRAINT "solicitud_estado_valido" CHECK ("est_solicitud_provision_fondos" BETWEEN 0 AND 6);
ALTER TABLE "solicitud_provision_fondos" ADD CONSTRAINT "solicitud_dias_positivos" CHECK ("dias_gasto" > 0);
ALTER TABLE "liquidacion_provision_fondos" ADD CONSTRAINT "liquidacion_estado_valido" CHECK ("est_liquidacion_provision_fondos" BETWEEN 0 AND 6);
ALTER TABLE "liquidacion_provision_fondos" ADD CONSTRAINT "liquidacion_origen_valido" CHECK ("origen_observacion" IS NULL OR "origen_observacion" IN ('AREA', 'CONTROL'));
ALTER TABLE "liquidacion_provision_fondos_detalle" ADD CONSTRAINT "detalle_importe_positivo" CHECK ("importe_total_documento" > 0);
ALTER TABLE "liquidacion_provision_fondos_detalle" ADD CONSTRAINT "detalle_iva_valido" CHECK ("iva_documento" >= 0 AND "iva_documento" <= "importe_total_documento");
ALTER TABLE "liquidacion_provision_fondos_detalle" ADD CONSTRAINT "detalle_estado_valido" CHECK ("est_liquidacion_provision_fondos_detalle" IN (0, 1));
ALTER TABLE "departamento_lineas_presupuestaria" ADD CONSTRAINT "linea_importes_validos" CHECK ("imp_desglose_presupuestario" >= 0 AND "imp_ampliacion" >= 0 AND "imp_utilizado" >= 0);
ALTER TABLE "departamento_presupuesto" ADD CONSTRAINT "presupuesto_estado_valido" CHECK ("est_departamento_presupuesto" IN (0, 1));
ALTER TABLE "persona" ADD CONSTRAINT "persona_estado_valido" CHECK ("est_persona" IN (0, 1));
ALTER TABLE "ajuste_liquidacion" ADD CONSTRAINT "ajuste_tipo_valido" CHECK ("tipo" IN ('REEMBOLSO', 'DESCUENTO') AND "importe" > 0);
ALTER TABLE "asiento_contable" ADD CONSTRAINT "asiento_importes_validos" CHECK ("debe" >= 0 AND "haber" >= 0);
