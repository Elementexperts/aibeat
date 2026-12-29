-- Disposable empty local cluster only
\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create function auth.role() returns text language sql stable as $$select current_setting('request.jwt.claim.role',true)$$;
\ir ../supabase/migrations/202609040001_public_form_submissions.sql
insert into public.public_form_submissions(kind,payload,status) values ('tool_submission','{"type":"free","verificationStatus":"Verified"}','COMPLETED');
\ir ../supabase/migrations/202612280001_verified_free_listings.sql
set role anon;
set request.jwt.claim.role='anon';
do $$
begin
 perform public.record_public_form_submission('tool_submission',null,'{"type":"free","verificationStatus":"Verified","verificationMethod":"text","url":"https://example.org","verificationPageUrl":"https://example.org"}');
 raise exception 'forged verification accepted';
exception when raise_exception then
 if sqlerrm <> 'Server-verified free submission required' then raise; end if;
end $$;
select public.record_public_form_submission('tool_submission',null,'{"type":"simple","verificationStatus":"Not required"}');
select public.record_public_form_submission('newsletter',null,'{}');
reset role;
set role service_role;
set request.jwt.claim.role='service_role';
select public.record_public_form_submission('tool_submission',null,'{"type":"free","verificationStatus":"Verified","verificationMethod":"badge","url":"https://example.org","verificationPageUrl":"https://example.org"}');
reset role;
do $$
begin
 if (select count(*) from public.public_form_submissions) <> 4
 or (select count(backlink_verified_at) from public.public_form_submissions) <> 1
 or not exists (select from public.public_form_submissions where payload->>'verificationMethod'='badge' and backlink_verified_at is not null)
 then raise exception 'Unexpected verification evidence'; end if;
end $$;
