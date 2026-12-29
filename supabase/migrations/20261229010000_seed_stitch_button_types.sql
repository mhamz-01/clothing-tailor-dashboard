-- Step 2 of 2: run after 20261229000000. Shalwar Kameez orders look the picked
-- type up here. Prices start at 0 and are set on the tailor Settings page.
insert into button_types (code)
values
  ('chamak_tar_single'), ('tanka_pe_tanka'), ('chamak_tar_pin'), ('chamak_tar_zanjeeri'),
  ('double_zanjeeri'), ('choka'), ('double_choka'), ('gum_silai')
on conflict (code) do nothing;
