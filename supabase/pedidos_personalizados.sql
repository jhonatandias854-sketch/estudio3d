-- Pedidos personalizados: o cliente descreve a peça e manda fotos de referência pela loja.
-- O público só consegue ENVIAR (inserir); só o gestor lê, responde e apaga.

create table if not exists public.custom_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  contact text not null check (char_length(contact) between 8 and 40),
  description text not null check (char_length(description) between 5 and 2000),
  qty int not null default 1 check (qty between 1 and 1000),
  size text check (char_length(size) <= 120),
  colors text check (char_length(colors) <= 200),
  due_date date,
  photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 3),
  status text not null default 'novo' check (status in ('novo', 'orcado', 'aceito', 'recusado')),
  quote numeric,
  admin_notes text,
  order_id uuid,
  updated_at timestamptz not null default now()
);

alter table public.custom_requests enable row level security;

-- Gestor: tudo
drop policy if exists admin_all on public.custom_requests;
create policy admin_all on public.custom_requests for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Público: só envia um pedido novo, sem mexer nos campos do gestor
revoke all on public.custom_requests from anon;
grant insert (name, contact, description, qty, size, colors, due_date, photo_paths) on public.custom_requests to anon;
drop policy if exists public_send on public.custom_requests;
create policy public_send on public.custom_requests for insert to anon, authenticated
  with check (
    status = 'novo' and quote is null and admin_notes is null and order_id is null
    and (select bool_and(p like 'uploads/%' and p not like '%..%') from unnest(photo_paths) p) is not false
  );

-- Fotos de referência: bucket privado, até 8 MB por foto, só imagens
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pedidos', 'pedidos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists pedidos_public_upload on storage.objects;
create policy pedidos_public_upload on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'pedidos' and (storage.foldername(name))[1] = 'uploads');

drop policy if exists pedidos_admin_read on storage.objects;
create policy pedidos_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'pedidos' and (select private.is_admin()));

drop policy if exists pedidos_admin_delete on storage.objects;
create policy pedidos_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'pedidos' and (select private.is_admin()));
