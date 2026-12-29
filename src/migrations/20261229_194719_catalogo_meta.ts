import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "manufacturer" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_manufacturer" varchar;
  ALTER TABLE "settings" ADD COLUMN "meta_catalog" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" DROP COLUMN "manufacturer";
  ALTER TABLE "_products_v" DROP COLUMN "version_manufacturer";
  ALTER TABLE "settings" DROP COLUMN "meta_catalog";`)
}
