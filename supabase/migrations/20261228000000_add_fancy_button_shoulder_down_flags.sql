-- Step 1 of 2: "Fancy Button" and "Shoulder Down" checkboxes for Shalwar Kameez
-- and Shirt. Shirt stores the codes directly, so this is all it needs.
--
-- Run this on its own, before 20261228010000: Postgres can't use a new enum
-- value in the same transaction that adds it.
alter type style_flag_code add value if not exists 'fancy_button';
alter type style_flag_code add value if not exists 'shoulder_down';
