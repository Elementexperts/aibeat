-- Disposable empty local database only.
\ir verified-backlinks.sql
reset role;
\ir ../supabase/migrations/202612290001_tool_receipt_step.sql
do $$
declare
  recipient text := 'receipt@example.org';
  body jsonb := '{"type":"simple","verificationStatus":"Not required","receiptDelivery":"immediate","url":"https://example.org"}';
  item uuid;
begin
  if has_function_privilege('anon','public.tool_receipt_step(uuid,text,text)','execute')
    or has_function_privilege('authenticated','public.tool_receipt_step(uuid,text,text)','execute')
    then raise exception 'unsafe grants'; end if;
  item := public.record_public_form_submission('tool_submission',recipient,body);
  if public.tool_receipt_step(item,'other@example.org','reserve') then raise exception 'wrong recipient'; end if;
  if not public.tool_receipt_step(item,recipient,'reserve') then raise exception 'reservation failed'; end if;
  if public.tool_receipt_step(item,recipient,'reserve') then raise exception 'duplicate reservation'; end if;
  if not public.tool_receipt_step(item,recipient,'accepted') then raise exception 'completion failed'; end if;
  if public.tool_receipt_step(item,recipient,'failed') then raise exception 'overwritten'; end if;
  item := public.record_public_form_submission('tool_submission',recipient,body);
  if public.tool_receipt_step(item,recipient,'reserve') then raise exception 'repeat delivery'; end if;
end $$;
