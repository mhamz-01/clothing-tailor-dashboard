-- Step 1 of 2: "3 Spin Bookram" and "Kuf Double Bookram" checkboxes for Shalwar Kameez.
--
-- Run this on its own, before 20261231010000: Postgres can't use a new enum
-- value in the same transaction that adds it.
alter type style_flag_code add value if not exists '3_spin_bookram';
alter type style_flag_code add value if not exists 'kuf_double_bookram';
