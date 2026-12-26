-- Two new jaib designs: the plain pocket with its name written inside.
--   12 = Turn Jaib (ٹرن جیب)
--   13 = Jaib ke neeche jaib (جیب کے نیچے جیب)
-- order_part_designs and shirt_part_designs only accept designs listed in
-- design_catalog, so saving an order with 12 or 13 fails until this has run.
insert into design_catalog (part_type, design_no, image_path)
values
  ('jaib', 12, '/kameez-shalwar-assets/pockets/pocket12.png'),
  ('jaib', 13, '/kameez-shalwar-assets/pockets/pocket13.png')
on conflict (part_type, design_no) do nothing;
