/**
 * Runs supabase/migrations/0001_init.sql twice against an in-memory Postgres (PGlite)
 * and exercises the order function. Acceptance check: "run twice in a row without errors".
 *
 *   npm run test:migration
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

async function main() {
  const sql = await readFile(path.join(process.cwd(), "supabase", "migrations", "0001_init.sql"), "utf8");
  const db = new PGlite();

  // Roles that exist on every Supabase project.
  await db.exec(`
    do $$ begin
      create role anon; exception when duplicate_object then null; end $$;
    do $$ begin
      create role authenticated; exception when duplicate_object then null; end $$;
    do $$ begin
      create role service_role; exception when duplicate_object then null; end $$;
  `);

  for (const run of [1, 2]) {
    await db.exec(sql);
    console.log(`run ${run}: ok`);
  }

  const { rows: [product] } = await db.query<{ id: string }>(
    `insert into products (name, slug, price_eur, stock_qty) values ('Колие тест', 'kolie-test', 25.90, 1) returning id`,
  );
  const payload = (price: number) =>
    JSON.stringify({
      customer_name: "Тест Тестова",
      phone: "0888123456",
      delivery_type: "office",
      econt_office_code: "1234",
      subtotal_eur: price,
      shipping_eur: null,
      total_eur: price,
      items: [{ product_id: product.id, product_name: "Колие тест", product_slug: "kolie-test", unit_price_eur: price, qty: 1 }],
    });

  await db.query(`select * from place_order($1::jsonb)`, [payload(1)]).then(
    () => { throw new Error("tampered price was accepted"); },
    (e: Error) => console.log("tampered price rejected:", e.message),
  );

  const { rows: [order] } = await db.query<{ order_number: string }>(`select * from place_order($1::jsonb)`, [payload(25.9)]);
  console.log("order placed:", order.order_number);

  await db.query(`select * from place_order($1::jsonb)`, [payload(25.9)]).then(
    () => { throw new Error("oversold"); },
    (e: Error) => console.log("second order rejected:", e.message),
  );

  const { rows: limits } = await db.query<{ ok: boolean }>(
    `select hit_rate_limit('t', 2, 60) as ok union all select hit_rate_limit('t', 2, 60) union all select hit_rate_limit('t', 2, 60)`,
  );
  console.log("rate limit:", limits.map((r) => r.ok).join(","));

  await db.exec(sql);
  console.log("run 3 (after data): ok");
  await db.close();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
