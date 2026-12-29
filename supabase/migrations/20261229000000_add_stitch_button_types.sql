-- Step 1 of 2: the client's new Button Type list (handwritten note, 2026-12-29)
-- for Shalwar Kameez and Shirt. The old codes stay: past orders point at them.
--
-- Run this on its own, before 20261229010000: Postgres can't use a new enum
-- value in the same transaction that adds it.
alter type button_type_code add value if not exists 'chamak_tar_single';
alter type button_type_code add value if not exists 'tanka_pe_tanka';
alter type button_type_code add value if not exists 'chamak_tar_pin';
alter type button_type_code add value if not exists 'chamak_tar_zanjeeri';
alter type button_type_code add value if not exists 'double_zanjeeri';
alter type button_type_code add value if not exists 'choka';
alter type button_type_code add value if not exists 'double_choka';
alter type button_type_code add value if not exists 'gum_silai';
