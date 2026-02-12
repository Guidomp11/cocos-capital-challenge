import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddIndexes1770829601477 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "idx_instruments_ticker" ON "instruments" ("ticker")`,
    );

    await queryRunner.query(
      `CREATE INDEX "idx_orders_user_status_datetime" ON "orders" ("userid", "status", "datetime")`,
    );

    await queryRunner.query(
      `CREATE INDEX "idx_marketdata_instrument_date" ON "marketdata" ("instrumentid", "date" DESC)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "idx_instruments_ticker"`);
    await queryRunner.query(`DROP INDEX "idx_orders_user_status_datetime"`);
    await queryRunner.query(`DROP INDEX "idx_marketdata_instrument_date"`);
  }
}
