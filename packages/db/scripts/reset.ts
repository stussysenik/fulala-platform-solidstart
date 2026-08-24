// Wipe all data (keep schema) — handy for a clean demo.
import { getDb } from "../src/connection.ts";

const db = getDb();
db.exec(`
  DELETE FROM game_events;
  DELETE FROM game_profiles;
  DELETE FROM order_ledger;
  DELETE FROM payments;
  DELETE FROM order_lines;
  DELETE FROM orders;
  DELETE FROM customers;
  DELETE FROM reservations;
  DELETE FROM menu_items;
  DELETE FROM categories;
  DELETE FROM staff;
`);
console.log("All data wiped. Run `pnpm db:seed` to reseed.");
