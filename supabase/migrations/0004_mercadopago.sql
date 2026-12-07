alter table orders
  add column if not exists payment_provider text not null default 'manual',
  add column if not exists payment_id text,
  add column if not exists payment_status text not null default 'pending',
  add column if not exists payment_status_detail text not null default '',
  add column if not exists pix_qr_code text not null default '',
  add column if not exists pix_qr_code_base64 text not null default '',
  add column if not exists pix_ticket_url text not null default '',
  add column if not exists payment_updated_at timestamptz;

create unique index if not exists orders_payment_id_idx
  on orders(payment_id)
  where payment_id is not null;
