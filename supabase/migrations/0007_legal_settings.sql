insert into settings (key, value, updated_at)
values
  ('legal_name', '', now()),
  ('legal_document', '', now()),
  ('legal_address', '', now()),
  ('business_hours', '', now()),
  ('exchange_days', '', now()),
  ('exchange_shipping_rule', '', now())
on conflict (key) do nothing;
