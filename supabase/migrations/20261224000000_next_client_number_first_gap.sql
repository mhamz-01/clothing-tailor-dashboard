-- Client No. auto-numbering now suggests the lowest unused number for a letter
-- instead of highest + 1 (client request): A-1, A-2, A-30 taken -> A-3.
--
-- Walks the letter's numbers in ascending order and stops at the first gap, so
-- it never reads past the answer. idx_clients_letter_number (letter, number
-- desc) already serves this by scanning backwards - no new index needed.
-- Numbers below or equal to the last one seen (A-0, or A-01 beside A-1) are
-- skipped rather than counted.
create or replace function next_client_number(p_letter text)
returns integer
language plpgsql
stable
as $$
declare
  v_next   integer := 1;
  v_number integer;
begin
  for v_number in
    select client_no_number
    from clients
    where client_no_letter = upper(p_letter)
    order by client_no_number
  loop
    exit when v_number > v_next;
    if v_number = v_next then
      v_next := v_next + 1;
    end if;
  end loop;
  return v_next;
end;
$$;
