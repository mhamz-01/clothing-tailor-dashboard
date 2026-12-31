-- Step 2 of 2: run after 20261231000000. Shalwar Kameez looks each checked flag
-- up in this catalog, so saving fails for a code that has no row here.
--
-- 2_jeb and no_jeb stay in the enum and catalog: old orders still point at them,
-- and Shirt still uses 2_jeb.
insert into style_flag_catalog (code)
values ('3_spin_bookram'), ('kuf_double_bookram')
on conflict (code) do nothing;
