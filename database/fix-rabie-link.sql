-- Fixes the Rabie Ridge Tattoos portfolio link (the address was missing the "e" in "rabie").
-- Paste into Supabase > SQL Editor > New query > Run.
update public.projects
set domain = 'www.rabie-ridge-tattoos.co.za'
where lower(domain) in ('rabi-ridge-tattoos.co.za', 'www.rabi-ridge-tattoos.co.za');
