-- Only new free submissions verified by the server can earn this timestamp.
-- No historical status strings are trusted or backfilled.
begin;
alter table public.public_form_submissions add column backlink_verified_at timestamptz;

create function public.guard_listing_backlink() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.backlink_verified_at := null;
  if new.kind <> 'tool_submission' then return new; end if;
  if new.payload->>'type' in ('simple','featured','spotlight_pro') then
    if new.payload->>'verificationStatus' is distinct from 'Not required' then
      raise exception 'Invalid paid submission';
    end if;
    return new;
  end if;
  if (select auth.role()) is distinct from 'service_role'
    or new.payload->>'type' is distinct from 'free'
    or new.payload->>'verificationStatus' is distinct from 'Verified'
    or coalesce(new.payload->>'verificationMethod','') not in ('text','badge')
    or coalesce(new.payload->>'verificationPageUrl','') !~* '^https://'
    or coalesce(new.payload->>'url','') !~* '^https://'
  then raise exception 'Server-verified free submission required'; end if;
  new.backlink_verified_at := now();
  return new;
end;
$$;
revoke all on function public.guard_listing_backlink() from public;
create trigger guard_listing_backlink before insert on public.public_form_submissions
for each row execute function public.guard_listing_backlink();
grant execute on function public.record_public_form_submission(text, text, jsonb) to service_role;
commit;
