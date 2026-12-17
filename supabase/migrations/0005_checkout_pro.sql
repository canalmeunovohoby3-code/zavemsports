alter table orders
  add column if not exists payment_preference_id text;

alter table orders
  drop constraint if exists orders_payment_method_check;

alter table orders
  add constraint orders_payment_method_check
  check (payment_method in ('pix', 'credit_card', 'checkout_pro'));
