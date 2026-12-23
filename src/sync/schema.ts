import { column, Schema, Table } from '@powersync/web';

// Local SQLite mirror of the synced Postgres tables (see powersync/sync-streams.yaml).
const businesses = new Table({
  name: column.text,
  plan: column.text,
  gst_scheme: column.text,
  gstin: column.text,
  created_at: column.text,
});

const business_members = new Table(
  { business_id: column.text, user_id: column.text, role: column.text, created_at: column.text },
  { indexes: { user: ['user_id'] } },
);

const locations = new Table({ business_id: column.text, name: column.text, created_at: column.text });

const products = new Table(
  { business_id: column.text, name: column.text, created_by: column.text, created_at: column.text },
  { indexes: { business: ['business_id'] } },
);

export const AppSchema = new Schema({ businesses, business_members, locations, products });
export type Database = (typeof AppSchema)['types'];
export type Product = Database['products'];
export type Business = Database['businesses'];
