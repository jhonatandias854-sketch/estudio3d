-- Estúdio 3D — banco de dados (Supabase / Postgres)
-- Rode este arquivo inteiro no SQL Editor do Supabase.
-- Depois: crie seu usuário em Authentication > Users e rode o INSERT no final (com seu e-mail).

-- Quem pode gerenciar a loja
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Função fora do schema exposto pela API
create schema if not exists private;
grant usage on schema private to authenticated;
create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- Configurações (uma linha só)
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict do nothing;

create table if not exists public.filaments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  material text,
  color text,
  color_hex text default '#888888',
  brand text,
  price_kg numeric(10,2) not null default 0,
  remaining_g numeric(10,1) not null default 0,
  in_stock boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  category text default '',
  image text default '',            -- URL ou imagem reduzida (data URL)
  makerworld_url text default '',   -- privado
  license text not null default 'nao_verificada', -- privado: comercial | comprada | pessoal | nao_verificada
  notes text default '',            -- privado
  materials jsonb not null default '[]'::jsonb,   -- [{filament_id, grams}] gramas do projeto
  grams_real numeric,               -- peso real com torre e purgas
  print_hours numeric not null default 0,
  labor_min numeric not null default 0,
  extra_cost numeric not null default 0,
  margin numeric,                   -- null = margem padrão
  price_manual numeric,             -- null = preço sugerido
  sale_price numeric not null default 0,          -- preço final calculado pelo site
  colors jsonb not null default '[]'::jsonb,
  availability text not null default 'Sob encomenda',
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  date date not null default current_date,
  kind text not null check (kind in ('receita','despesa','investimento')),
  category text,
  description text,
  amount numeric(12,2) not null default 0,
  product_id uuid references public.products(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.trends (
  id uuid primary key default gen_random_uuid(),
  term text not null,
  category text not null default 'Geral',
  interest int not null default 0 check (interest between 0 and 100),
  notes text default '',
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer text not null,
  contact text default '',
  product_id uuid references public.products(id) on delete set null,
  product_name text not null default '',
  qty int not null default 1 check (qty > 0),
  color text default '',
  unit_price numeric(12,2) not null default 0,
  status text not null default 'novo' check (status in ('novo','pago','imprimindo','pronto','enviado','cancelado')),
  due_date date,
  notes text default '',
  transaction_id uuid references public.transactions(id) on delete set null,
  stock_deducted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Segurança: só administradores leem e escrevem as tabelas
alter table public.admins enable row level security;
alter table public.settings enable row level security;
alter table public.filaments enable row level security;
alter table public.products enable row level security;
alter table public.transactions enable row level security;
alter table public.trends enable row level security;
alter table public.orders enable row level security;

drop policy if exists admins_self on public.admins;
create policy admins_self on public.admins for select to authenticated using (user_id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['settings','filaments','products','transactions','trends','orders'] loop
    execute format('drop policy if exists admin_all on public.%I', t);
    execute format('create policy admin_all on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
end $$;

-- Informações públicas da loja (nome, frase, WhatsApp, Instagram)
create table if not exists public.store_public (
  id int primary key default 1 check (id = 1),
  store_name text, tagline text, whatsapp text, instagram text,
  updated_at timestamptz not null default now()
);
insert into public.store_public (id) values (1) on conflict do nothing;
alter table public.store_public enable row level security;
drop policy if exists store_public_read on public.store_public;
create policy store_public_read on public.store_public for select to anon, authenticated using (true);
drop policy if exists store_public_admin on public.store_public;
create policy store_public_admin on public.store_public for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- Catálogo: o público só enxerga colunas públicas de peças publicadas (sem licença, custos ou anotações)
revoke select on public.products from anon;
grant select (id, name, description, category, image, availability, sale_price, colors, created_at, published) on public.products to anon;
drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select to anon using (published);
create or replace view public.catalog with (security_invoker = true) as
  select id, name, description, category, image, availability, sale_price, colors, created_at
  from public.products where published order by created_at desc;
grant select on public.catalog to anon, authenticated;

-- Depois de criar seu usuário, troque o e-mail e rode:
-- insert into public.admins (user_id) select id from auth.users where email = 'seu-email@exemplo.com';
