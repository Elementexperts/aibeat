create or replace function public.capture_email_unsubscribe() returns trigger
language plpgsql security definer set search_path = '' as $$
declare normalized text; detail text;
begin
  if new.kind <> 'unsubscribe' then return new; end if;
  normalized := lower(btrim(new.email));
  -- Only these published group mailboxes are protected. Never exempt a domain
  -- or bypass a separate manual suppression in the delivery checks.
  if normalized in ('hello@aibeat.dev','info@aibeat.dev','privacy@aibeat.dev') then
    raise exception 'Enter the email address that received the newsletter' using errcode = '22023';
  end if;
  -- An administrator can archive a mistaken internal request without losing
  -- its original payload. It no longer represents a recipient for reconciliation.
  if tg_op = 'UPDATE' and new.email is null and new.status = 'COMPLETED'
     and old.kind = 'unsubscribe' and lower(btrim(old.email)) in ('hello@aibeat.dev','info@aibeat.dev','privacy@aibeat.dev')
     and new.payload = old.payload and new.payload->>'email' = old.email then
    return new;
  end if;
  if normalized is null or normalized !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Invalid unsubscribe address';
  end if;
  detail := nullif(left(btrim(new.payload->>'reason'),600),'');
  insert into public.email_suppressions(email,reason,source,suppressed_at,created_at)
  values(normalized,detail,'unsubscribe',now(),now())
  on conflict(email) do update set reason=coalesce(email_suppressions.reason,excluded.reason),
    source=coalesce(email_suppressions.source,excluded.source);
  return new;
end $$;
revoke all on function public.capture_email_unsubscribe() from public, anon, authenticated, service_role;
