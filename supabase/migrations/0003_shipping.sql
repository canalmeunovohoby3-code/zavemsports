alter table products
  add column if not exists weight_kg numeric(6, 3) not null default 0.300,
  add column if not exists height_cm integer not null default 4,
  add column if not exists width_cm integer not null default 16,
  add column if not exists length_cm integer not null default 20;

alter table orders
  add column if not exists shipping_service_id text not null default '',
  add column if not exists shipping_company text not null default '',
  add column if not exists shipping_delivery_days integer;

insert into settings (key, value)
values ('origin_cep', '')
on conflict (key) do nothing;
