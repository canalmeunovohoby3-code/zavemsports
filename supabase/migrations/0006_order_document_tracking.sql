alter table orders
  add column if not exists customer_document text not null default '';

alter table orders
  add column if not exists tracking_code text not null default '';
