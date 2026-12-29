-- An order can now have several button types (silai) instead of one, on Shalwar
-- Kameez and Shirt. They are saved in a new button_types array column.
--
-- RUN THIS BEFORE DEPLOYING THE APP CODE THAT SENDS p_button_type_codes, and after
-- the other two 20261229 files. The app version before this one keeps working: the
-- type it sends is saved into the new column too. The old single-type columns stay
-- untouched, but the app no longer reads them.

alter table shalwar_kameez_details add column button_types button_type_code[] not null default '{}';
alter table shirt_details add column button_types button_type_code[] not null default '{}';

-- Existing orders keep the type they were saved with.
-- The updated_at triggers are paused so this doesn't mark them as edited.
alter table shalwar_kameez_details disable trigger trg_skd_updated_at;
alter table shirt_details disable trigger trg_shirt_details_updated_at;
update shalwar_kameez_details d set button_types = array[bt.code] from button_types bt where bt.id = d.button_type_id;
update shirt_details set button_types = array[button_type] where button_type is not null;
alter table shalwar_kameez_details enable trigger trg_skd_updated_at;
alter table shirt_details enable trigger trg_shirt_details_updated_at;

-- Same bodies as in 20261224010000 plus the new column. Dropped first because a new
-- parameter would otherwise create a second, ambiguous version of the function.
drop function create_shalwar_kameez_order;

create or replace function create_shalwar_kameez_order(
  p_client_no             text,
  p_client_name           text,
  p_phone_no              text,
  p_order_type            order_type_enum,
  p_quantity              int,
  p_delivery_date         date,
  p_tailoring_amount      numeric,
  p_cloth_amount          numeric,
  p_shilling_amt          numeric,
  p_others_amt            numeric,
  p_advance_amt           numeric,
  p_measurements          jsonb,
  p_note1                 text,
  p_note2                 text,
  p_pocket_type_code      pocket_type_code,
  p_bain_gala_type_code   bain_gala_type_code,
  p_collar_type_code      collar_type_code,
  p_daman_type_code       daman_type_code,
  p_button_type_code      button_type_code,
  p_bain_size             text,
  p_collar_size           text,
  p_extra_no1             numeric,
  p_extra_no2             numeric,
  p_style_flag_codes      style_flag_code[],
  p_part_designs          jsonb,
  p_book_date             date default null,
  p_button_type_codes     button_type_code[] default null
) returns bigint
language plpgsql
as $$
declare
  v_client_id  bigint;
  v_order_id   bigint;
  v_skd_id     bigint;
  v_total      numeric(10,2);
  v_balance    numeric(10,2);
  v_flag_code  style_flag_code;
  v_part       jsonb;
begin
  insert into clients (client_no, client_name, phone_no, order_type)
  values (p_client_no, p_client_name, p_phone_no, p_order_type)
  on conflict (client_no) do update
    set client_name = excluded.client_name,
        phone_no    = excluded.phone_no,
        order_type  = excluded.order_type
  returning client_id into v_client_id;

  v_total := p_tailoring_amount + p_cloth_amount + p_shilling_amt + p_others_amt;
  v_balance := v_total - p_advance_amt;

  insert into garment_orders (
    client_id, garment_type, quantity, delivery_date,
    tailoring_amount, cloth_amount, shilling_amt, others_amt,
    total_amt, advance_amt, balance_amt, book_date
  ) values (
    v_client_id, 'kameez_shalwar', p_quantity, p_delivery_date,
    p_tailoring_amount, p_cloth_amount, p_shilling_amt, p_others_amt,
    v_total, p_advance_amt, v_balance,
    coalesce(p_book_date, (now() at time zone 'Asia/Karachi')::date)
  ) returning order_id into v_order_id;

  insert into shalwar_kameez_details (
    order_id, lambai, chaati, bazu, teera, collar, kamar, daman,
    shalwar_lambai, pancha, note1, note2,
    pocket_type_id, bain_gala_type_id, collar_type_id, daman_type_id, button_type_id,
    bain_size, collar_size, extra_no1, extra_no2, button_types
  ) values (
    v_order_id,
    (p_measurements->>'lambai')::numeric,
    (p_measurements->>'chaati')::numeric,
    (p_measurements->>'bazu')::numeric,
    (p_measurements->>'teera')::numeric,
    (p_measurements->>'collar')::numeric,
    (p_measurements->>'kamar')::numeric,
    (p_measurements->>'daman')::numeric,
    (p_measurements->>'shalwar_lambai')::numeric,
    (p_measurements->>'pancha')::numeric,
    p_note1, p_note2,
    (select id from pocket_types where code = p_pocket_type_code),
    (select id from bain_gala_types where code = p_bain_gala_type_code),
    (select id from collar_types where code = p_collar_type_code),
    (select id from daman_types where code = p_daman_type_code),
    (select id from button_types where code = p_button_type_code),
    p_bain_size, p_collar_size, p_extra_no1, p_extra_no2,
    coalesce(p_button_type_codes, array_remove(array[p_button_type_code], null))
  ) returning id into v_skd_id;

  if p_style_flag_codes is not null then
    foreach v_flag_code in array p_style_flag_codes loop
      insert into order_style_flags (shalwar_kameez_detail_id, style_flag_id)
      values (v_skd_id, (select id from style_flag_catalog where code = v_flag_code));
    end loop;
  end if;

  if p_part_designs is not null then
    for v_part in select * from jsonb_array_elements(p_part_designs) loop
      insert into order_part_designs (shalwar_kameez_detail_id, part_type, size1, size2, design_no)
      values (
        v_skd_id,
        (v_part->>'part_type')::part_type_enum,
        nullif(v_part->>'size1', ''),
        nullif(v_part->>'size2', ''),
        nullif(v_part->>'design_no', '')::int
      );
    end loop;
  end if;

  return v_order_id;
end;
$$;

create or replace function create_shirt_order(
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
  p_part_designs      jsonb,
  p_book_date         date default null
) returns bigint
language plpgsql
set search_path = public
as $$
declare
  v_order_id   bigint;
  v_detail_id  bigint;
begin
  v_order_id := create_garment_order_shell(
    'shirt', p_client_no, p_client_name, p_phone_no, p_quantity, p_delivery_date,
    p_tailoring_amount, p_cloth_amount, p_shilling_amt, p_others_amt, p_advance_amt, p_book_date
  );

  insert into shirt_details (
    order_id,
    lambai, lambai_2, chaati, chaati_2, bazu, bazu_2, teera, teera_2,
    collar, collar_2, kamar, kamar_2, daman, daman_2, note,
    bain_gala, bain_design_no, collar_type, collar_design_no, button_type, style_flags,
    bain_size, collar_size, button_types
  )
  select
    v_order_id,
    r.lambai, r.lambai_2, r.chaati, r.chaati_2, r.bazu, r.bazu_2, r.teera, r.teera_2,
    r.collar, r.collar_2, r.kamar, r.kamar_2, r.daman, r.daman_2, r.note,
    r.bain_gala, r.bain_design_no, r.collar_type, r.collar_design_no, r.button_type,
    coalesce(r.style_flags, '{}'),
    r.bain_size, r.collar_size,
    coalesce(r.button_types, array_remove(array[r.button_type], null))
  from jsonb_populate_record(null::shirt_details, p_details) r
  returning id into v_detail_id;

  insert into shirt_part_designs (shirt_detail_id, part_type, size1, size2, design_no)
  select v_detail_id, p.part_type, nullif(p.size1, ''), nullif(p.size2, ''), p.design_no
  from jsonb_to_recordset(coalesce(p_part_designs, '[]'::jsonb))
    as p(part_type part_type_enum, size1 text, size2 text, design_no int);

  return v_order_id;
end;
$$;

create or replace function fetch_latest_order_for_client(p_client_no text)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'order_id', go.order_id,
    'created_at', go.created_at,
    'book_date', go.book_date,
    'client_name', c.client_name,
    'phone_no', c.phone_no,
    'measurements', jsonb_build_object(
      'lambai', skd.lambai,
      'chaati', skd.chaati,
      'bazu', skd.bazu,
      'teera', skd.teera,
      'collar', skd.collar,
      'kamar', skd.kamar,
      'daman', skd.daman,
      'shalwar_lambai', skd.shalwar_lambai,
      'pancha', skd.pancha
    ),
    'note1', skd.note1,
    'note2', skd.note2,
    'pocket_type_code', pt.code,
    'bain_gala_type_code', bg.code,
    'collar_type_code', ct.code,
    'daman_type_code', dt.code,
    'button_type_code', bt.code,
    'button_type_codes', to_jsonb(skd.button_types),
    'bain_size', skd.bain_size,
    'collar_size', skd.collar_size,
    'extra_no1', skd.extra_no1,
    'extra_no2', skd.extra_no2,
    'style_flag_codes', (
      select coalesce(jsonb_agg(sfc.code), '[]'::jsonb)
      from order_style_flags osf
      join style_flag_catalog sfc on sfc.id = osf.style_flag_id
      where osf.shalwar_kameez_detail_id = skd.id
    ),
    'part_designs', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'part_type', opd.part_type,
        'size1', opd.size1,
        'size2', opd.size2,
        'design_no', opd.design_no
      )), '[]'::jsonb)
      from order_part_designs opd
      where opd.shalwar_kameez_detail_id = skd.id
    )
  )
  from clients c
  join garment_orders go on go.client_id = c.client_id
  join shalwar_kameez_details skd on skd.order_id = go.order_id
  left join pocket_types pt on pt.id = skd.pocket_type_id
  left join bain_gala_types bg on bg.id = skd.bain_gala_type_id
  left join collar_types ct on ct.id = skd.collar_type_id
  left join daman_types dt on dt.id = skd.daman_type_id
  left join button_types bt on bt.id = skd.button_type_id
  where c.client_no = upper(p_client_no)
  order by go.order_id desc
  limit 1;
$$;

-- Make the API pick up the new function signatures immediately.
notify pgrst, 'reload schema';
