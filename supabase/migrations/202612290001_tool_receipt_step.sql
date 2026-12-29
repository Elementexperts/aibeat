-- Only a trusted server may reserve a new receipt. No historical mail or automatic retries.
begin;
create function public.tool_receipt_step(p_id uuid, p_email text, p_step text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  item public.public_form_submissions;
  next_state text;
begin
  if p_step = 'reserve' then
    -- Serialize the small rolling limits across concurrent requests.
    perform pg_advisory_xact_lock(29612026, 1);
  end if;
  select * into item from public.public_form_submissions
    where id=p_id and kind='tool_submission' and email=p_email
      and payload->>'receiptDelivery'='immediate' for update;
  if not found then return false; end if;
  if p_step='reserve' then
    if item.status <> 'NEW' or item.created_at < now()-interval '5 minutes'
      or item.payload ? 'receiptState' then return false; end if;
    if (select count(*) from public.public_form_submissions
        where kind='tool_submission' and created_at >= now()-interval '1 hour'
          and payload->>'receiptState' in ('reserved','accepted','uncertain')) >= 60
      or exists (select from public.public_form_submissions
        where kind='tool_submission' and created_at >= now()-interval '1 hour'
          and email=item.email and lower(payload->>'url')=lower(item.payload->>'url')
          and payload->>'receiptState' in ('reserved','accepted','uncertain'))
      or (select count(*) from public.public_form_submissions
        where kind='tool_submission' and created_at >= now()-interval '1 hour'
          and email=item.email and payload->>'receiptState' in ('reserved','accepted','uncertain')) >= 3
    then next_state := 'limited';
    else next_state := 'reserved'; end if;
  elsif p_step in ('accepted','uncertain','blocked','failed') and item.payload->>'receiptState'='reserved' then
    next_state := p_step;
  else return false;
  end if;
  update public.public_form_submissions set payload=payload || jsonb_build_object('receiptState',next_state)
    where id=p_id;
  return next_state <> 'limited';
end $$;
revoke all on function public.tool_receipt_step(uuid,text,text) from public,anon,authenticated;
grant execute on function public.tool_receipt_step(uuid,text,text) to service_role;
commit;
