-- Step 2 of 2: run after 20261228000000. Shalwar Kameez looks each checked flag
-- up in this catalog, so saving fails for a code that has no row here.
insert into style_flag_catalog (code)
values ('fancy_button'), ('shoulder_down')
on conflict (code) do nothing;
