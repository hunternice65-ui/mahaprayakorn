-- Mahaprayakorn initial Supabase schema
-- Apply in Supabase SQL Editor. Birth time is local civil time at birthplace.

create table public.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text, locale text not null default 'th' check (locale in ('th','en','zh')),
 role text not null default 'user' check (role in ('user','admin')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.birth_profiles (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 label text not null default 'ดวงของฉัน',
 birth_date date not null, birth_time time without time zone not null,
 birth_place text not null, birth_country text,
 birth_sex text not null check (birth_sex in ('male','female','unknown')),
 time_accuracy text not null check (time_accuracy in ('exact','approx','unknown')),
 calendar_mode text not null default 'local-civil-time' check (calendar_mode='local-civil-time'),
 consent_at timestamptz not null default now(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check (char_length(label) between 1 and 100), check (char_length(birth_place) between 1 and 200)
);
create index birth_profiles_owner_idx on public.birth_profiles(user_id,created_at desc);

create table public.destiny_charts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 birth_profile_id uuid references public.birth_profiles(id) on delete set null,
 engine_name text not null default 'ziwei', engine_version text not null, ruleset_version text not null,
 input_snapshot jsonb not null, result jsonb not null,
 calculated_at timestamptz not null default now(), is_saved boolean not null default true,
 created_at timestamptz not null default now()
);
create index destiny_charts_owner_idx on public.destiny_charts(user_id,calculated_at desc);

create table public.packages (
 id uuid primary key default gen_random_uuid(), code text not null unique, name text not null,
 description text, billing_interval text not null check (billing_interval in ('one_time','month','year')),
 price_minor integer not null check (price_minor>=0), currency char(3) not null default 'THB',
 entitlements jsonb not null default '{}'::jsonb, is_active boolean not null default false,
 sort_order integer not null default 0, created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.report_orders (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 birth_profile_id uuid references public.birth_profiles(id) on delete set null,
 package_id uuid references public.packages(id) on delete set null,
 report_type text not null,
 status text not null default 'pending' check (status in ('pending','awaiting_payment','paid','processing','completed','cancelled','refunded','failed')),
 amount_minor integer not null check (amount_minor>=0), currency char(3) not null default 'THB',
 report_payload jsonb, purchased_at timestamptz, completed_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index report_orders_owner_idx on public.report_orders(user_id,created_at desc);

create table public.subscriptions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 package_id uuid not null references public.packages(id),
 status text not null default 'pending' check (status in ('pending','trialing','active','past_due','cancelled','expired')),
 starts_at timestamptz, current_period_start timestamptz, current_period_end timestamptz,
 cancel_at_period_end boolean not null default false, cancelled_at timestamptz,
 provider text, provider_subscription_id text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(provider,provider_subscription_id)
);
create index subscriptions_owner_idx on public.subscriptions(user_id,status,current_period_end desc);

create table public.payments (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 report_order_id uuid references public.report_orders(id) on delete set null,
 subscription_id uuid references public.subscriptions(id) on delete set null,
 provider text not null, provider_payment_id text,
 status text not null default 'pending' check (status in ('pending','succeeded','failed','cancelled','refunded')),
 amount_minor integer not null check (amount_minor>=0), currency char(3) not null default 'THB',
 paid_at timestamptz, provider_payload jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(provider,provider_payment_id),
 check (num_nonnulls(report_order_id,subscription_id)=1)
);
create index payments_owner_idx on public.payments(user_id,created_at desc);

create table public.daily_forecasts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 birth_profile_id uuid references public.birth_profiles(id) on delete set null,
 forecast_date date not null, forecast_type text not null check (forecast_type in ('daily','monthly','yearly')),
 engine_version text not null, ruleset_version text not null, content jsonb not null,
 created_at timestamptz not null default now(),
 unique(user_id,birth_profile_id,forecast_date,forecast_type)
);
create index daily_forecasts_owner_idx on public.daily_forecasts(user_id,forecast_date desc);

create table public.access_logs (
 id bigint generated always as identity primary key,
 user_id uuid references auth.users(id) on delete set null,
 event_type text not null, resource_type text, resource_id uuid,
 metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);

create function public.set_updated_at() returns trigger language plpgsql
set search_path=public as $$
begin new.updated_at=now(); return new; end; $$;

create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger birth_profiles_updated before update on public.birth_profiles for each row execute function public.set_updated_at();
create trigger packages_updated before update on public.packages for each row execute function public.set_updated_at();
create trigger report_orders_updated before update on public.report_orders for each row execute function public.set_updated_at();
create trigger subscriptions_updated before update on public.subscriptions for each row execute function public.set_updated_at();
create trigger payments_updated before update on public.payments for each row execute function public.set_updated_at();

create function public.handle_new_user() returns trigger language plpgsql security definer
set search_path=public as $$
begin
 insert into public.profiles(user_id,display_name)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name'))
 on conflict(user_id) do nothing;
 return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.birth_profiles enable row level security;
alter table public.destiny_charts enable row level security;
alter table public.packages enable row level security;
alter table public.report_orders enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.daily_forecasts enable row level security;
alter table public.access_logs enable row level security;

create policy profile_read_own on public.profiles for select to authenticated using(auth.uid()=user_id);
create policy profile_update_own on public.profiles for update to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
revoke all on public.profiles from anon,authenticated;
grant select on public.profiles to authenticated;
grant update(display_name,locale) on public.profiles to authenticated;

create policy birth_read_own on public.birth_profiles for select to authenticated using(auth.uid()=user_id);
create policy birth_insert_own on public.birth_profiles for insert to authenticated with check(auth.uid()=user_id);
create policy birth_update_own on public.birth_profiles for update to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
create policy birth_delete_own on public.birth_profiles for delete to authenticated using(auth.uid()=user_id);
grant select,insert,update,delete on public.birth_profiles to authenticated;

create policy charts_read_own on public.destiny_charts for select to authenticated using(auth.uid()=user_id);
create policy charts_insert_own on public.destiny_charts for insert to authenticated with check (
 auth.uid()=user_id and (birth_profile_id is null or exists(
  select 1 from public.birth_profiles b where b.id=birth_profile_id and b.user_id=auth.uid()
 ))
);
create policy charts_delete_own on public.destiny_charts for delete to authenticated using(auth.uid()=user_id);
grant select,insert,delete on public.destiny_charts to authenticated;

create policy packages_read_active on public.packages for select to anon,authenticated using(is_active=true);
grant select on public.packages to anon,authenticated;

create policy orders_read_own on public.report_orders for select to authenticated using(auth.uid()=user_id);
create policy subscriptions_read_own on public.subscriptions for select to authenticated using(auth.uid()=user_id);
create policy payments_read_own on public.payments for select to authenticated using(auth.uid()=user_id);
create policy forecasts_read_own on public.daily_forecasts for select to authenticated using(auth.uid()=user_id);
grant select on public.report_orders,public.subscriptions,public.payments,public.daily_forecasts to authenticated;

revoke all on public.access_logs from anon,authenticated;
