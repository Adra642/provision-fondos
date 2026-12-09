-- Documents must now match the requested amount exactly (decision 0017).
-- Only the previous default is replaced; a limit chosen by an administrator is kept.
UPDATE "parametro" SET "valor" = '0' WHERE "clave" = 'limite_diferencia' AND "valor" = '100';
