insert into categories
  (name, slug, description, audience, kind, image_url, sort_order, is_active)
values
  ('Camisetas Adulto', 'camisetas-adulto', 'Camisetas básicas de algodão para acompanhar o dia a dia e o treino.', 'adulto', 'camiseta', '', 1, true),
  ('Bermudas Adulto', 'bermudas-adulto', 'Bermudas para vestir com liberdade e seguir em movimento.', 'adulto', 'bermuda', '', 2, true),
  ('Camisetas Plus Size', 'camisetas-plus-size', 'Camisetas plus size disponíveis na grade G1, G2 e G3.', 'plus', 'camiseta', '', 3, true),
  ('Bermudas Plus Size', 'bermudas-plus-size', 'Bermudas plus size disponíveis na grade G1, G2 e G3.', 'plus', 'bermuda', '', 4, true),
  ('Camisetas Infantil', 'camisetas-infantil', 'Camisetas infantis disponíveis nos tamanhos 02 ao 14, conforme estoque.', 'infantil', 'camiseta', '', 5, true),
  ('Bermudas Infantil', 'bermudas-infantil', 'Bermudas infantis disponíveis nos tamanhos 02 ao 14, conforme estoque.', 'infantil', 'bermuda', '', 6, true)
on conflict (slug) do nothing;

insert into settings (key, value)
values
  ('announcement', 'ZEVEN SPORTS — ESSENCIAIS PARA O SEU DIA A DIA'),
  ('banner_eyebrow', 'ZEVEN SPORTS · ESSENCIAIS'),
  ('banner_title', 'O essencial'),
  ('banner_accent', 'em movimento.'),
  ('banner_text', 'Camisetas de algodão, bermudas e uma grade pensada para diferentes corpos. Básicos para o dia a dia, do adulto ao infantil.'),
  ('banner_cta_label', 'Ver produtos'),
  ('banner_cta_href', '/catalogo'),
  ('banner_image', ''),
  ('banner_image_alt', ''),
  ('whatsapp_display', '(16) 99774-070'),
  ('whatsapp_number', '1699774070'),
  ('instagram_url', ''),
  ('logo_url', '/brand/logo-zeven.png'),
  ('contact_email', '')
on conflict (key) do nothing;

insert into home_sections
  (slug, title, subtitle, image_url, source_mode, source_category_id, source_audience, is_active, sort_order)
values
  ('mais-vendidos', 'Mais vendidos', 'As peças que mais saem na ZEVEN.', '', 'best_sellers', null, null, true, 1),
  ('novidades', 'Novidades', 'As peças mais recentes cadastradas na loja.', '', 'new_arrivals', null, null, true, 2),
  ('camisetas-adulto', 'Camisetas Adulto', 'Básicos de algodão para acompanhar o dia a dia.', '/editorial/category-camisetas.webp', 'category', (select id from categories where slug = 'camisetas-adulto'), null, true, 3),
  ('bermudas-adulto', 'Bermudas Adulto', 'Modelagens confortáveis para o calor e para a rotina.', '/editorial/category-bermudas.webp', 'category', (select id from categories where slug = 'bermudas-adulto'), null, true, 4),
  ('plus-size', 'Plus Size', 'Camisetas e bermudas na grade G1, G2 e G3.', '/editorial/category-plus.webp', 'audience', null, 'plus', true, 5),
  ('infantil', 'Infantil', 'Do 02 ao 14, para acompanhar cada fase.', '/editorial/category-infantil.webp', 'audience', null, 'infantil', true, 6)
on conflict (slug) do nothing;
