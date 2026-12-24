-- Waistcoat: new "Ghera" option (gol / none) and a "Seedha Shoulder" choice.
-- Run after 20261224010000_add_order_book_date.sql (checked first).

do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'garment_orders' and column_name = 'book_date') then
    raise exception 'Run 20261224010000_add_order_book_date.sql first';
  end if;
end;
$$;

-- The type is shared with Coat, whose form simply doesn't offer this choice.
alter type garment_shoulder_code add value if not exists 'seedha_shoulder' before 'none';

alter table waistcoat_details
  add column if not exists ghera text check (ghera in ('gol', 'none'));

-- Same body as before plus the ghera column.
create or replace function create_waistcoat_order(
  p_client_no         text,
  p_client_name       text,
  p_phone_no          text,
  p_quantity          int,
  p_delivery_date     date,
  p_tailoring_amount  numeric,
  p_cloth_amount      numeric,
  p_shilling_amt      numeric,
  p_others_amt        numeric,
  p_advance_amt       numeric,
  p_details           jsonb,
  p_book_date         date default null
) returns bigint
language plpgsql
set search_path = public
as $$
declare
  v_order_id bigint;
begin
  v_order_id := create_garment_order_shell(
    'waistcoat', p_client_no, p_client_name, p_phone_no, p_quantity, p_delivery_date,
    p_tailoring_amount, p_cloth_amount, p_shilling_amt, p_others_amt, p_advance_amt, p_book_date
  );

  insert into waistcoat_details (order_id, lambai, chaati, kamar, kandha, collar, hip, note, gala, shoulder, fancy_button, ghera)
  select v_order_id, r.lambai, r.chaati, r.kamar, r.kandha, r.collar, r.hip, r.note, r.gala, r.shoulder, r.fancy_button, r.ghera
  from jsonb_populate_record(null::waistcoat_details, p_details) r;

  return v_order_id;
end;
$$;
