-- =============================================================================
-- Seraphè: the ONLY migration. Edit this file for every schema change and re-run it.
--
-- WARNING: running it DELETES ALL DATA (products, orders, settings).
-- After running: `npm run import` to restore the catalogue.
-- On production, first: `supabase db dump --data-only > backup.sql`.
-- =============================================================================

-- 1) DROP ----------------------------------------------------------------------
drop table if exists
  order_status_history,
  order_items,
  orders,
  order_counters,
  product_images,
  product_categories,
  products,
  categories,
  settings,
  rate_limits
cascade;

drop function if exists set_updated_at() cascade;
drop function if exists next_order_number() cascade;
drop function if exists place_order(jsonb) cascade;
drop function if exists hit_rate_limit(text, integer, integer) cascade;
drop function if exists reorder_rows(text, uuid[]) cascade;

-- 2) CREATE --------------------------------------------------------------------

create function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Categories -------------------------------------------------------------------
create table categories (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (length(trim(name)) > 0),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  legacy_slug      text unique,
  parent_id        uuid references categories (id) on delete set null,
  description      text not null default '',
  image_url        text,
  image_public_id  text,
  sort_order       integer not null default 0,
  is_visible       boolean not null default true,
  created_at       timestamptz not null default now(),
  check (parent_id is distinct from id)
);

create index categories_parent_idx on categories (parent_id, sort_order);

-- Products ---------------------------------------------------------------------
create table products (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null check (length(trim(name)) > 0),
  slug                  text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  legacy_slug           text unique,
  short_description     text not null default '',
  description           text not null default '',
  materials             text not null default '',
  size                  text not null default '',
  -- [{ "name": "Дължина на колието", "values": ["35 см", "36 см"] }]
  options               jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array'),
  price_eur             numeric(10, 2) not null check (price_eur >= 0),
  compare_at_price_eur  numeric(10, 2) check (compare_at_price_eur is null or compare_at_price_eur > 0),
  stock_status          text not null default 'in_stock' check (stock_status in ('in_stock', 'out_of_stock')),
  stock_qty             integer check (stock_qty is null or stock_qty >= 0),
  is_custom             boolean not null default false,
  is_visible            boolean not null default true,
  is_featured           boolean not null default false,
  sort_order            integer not null default 0,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index products_visible_idx on products (is_visible, created_at desc);
create index products_featured_idx on products (is_featured) where is_featured;

create trigger products_updated_at before update on products
  for each row execute function set_updated_at();

create table product_categories (
  product_id   uuid not null references products (id) on delete cascade,
  category_id  uuid not null references categories (id) on delete cascade,
  primary key (product_id, category_id)
);

create index product_categories_category_idx on product_categories (category_id);

create table product_images (
  id                    uuid primary key default gen_random_uuid(),
  product_id            uuid not null references products (id) on delete cascade,
  cloudinary_public_id  text,
  url                   text not null,
  alt                   text not null default '',
  sort_order            integer not null default 0
);

create index product_images_product_idx on product_images (product_id, sort_order);

-- Orders -----------------------------------------------------------------------
create table order_counters (
  year  integer primary key,
  last  integer not null default 0
);

create table orders (
  id                     uuid primary key default gen_random_uuid(),
  order_number           text not null unique,
  status                 text not null default 'new'
                         check (status in ('new', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled')),
  customer_name          text not null,
  phone                  text not null,
  email                  text,
  note                   text not null default '',
  delivery_type          text not null check (delivery_type in ('office', 'address', 'apm')),
  econt_city_id          integer,
  econt_city_name        text,
  econt_post_code        text,
  econt_office_code      text,
  econt_office_name      text,
  -- { "street": "", "num": "", "quarter": "", "other": "" } for delivery to address
  address_json           jsonb,
  subtotal_eur           numeric(10, 2) not null check (subtotal_eur >= 0),
  -- null = the courier's tariff applies (Econt was unreachable when the order was placed)
  shipping_eur           numeric(10, 2) check (shipping_eur is null or shipping_eur >= 0),
  total_eur              numeric(10, 2) not null check (total_eur >= 0),
  econt_shipment_number  text,
  econt_label_url        text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index orders_created_idx on orders (created_at desc);
create index orders_status_idx on orders (status);

create trigger orders_updated_at before update on orders
  for each row execute function set_updated_at();

create table order_items (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references orders (id) on delete cascade,
  product_id      uuid references products (id) on delete set null,
  -- Copied at order time so the order stays correct if the product changes later.
  product_name    text not null,
  product_slug    text not null,
  options         jsonb not null default '{}'::jsonb,
  custom_text     text not null default '',
  unit_price_eur  numeric(10, 2) not null check (unit_price_eur >= 0),
  qty             integer not null check (qty between 1 and 20)
);

create index order_items_order_idx on order_items (order_id);

create table order_status_history (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders (id) on delete cascade,
  status      text not null,
  note        text not null default '',
  created_at  timestamptz not null default now()
);

create index order_status_history_order_idx on order_status_history (order_id, created_at);

-- Settings & rate limits ---------------------------------------------------------
create table settings (
  key    text primary key,
  value  jsonb not null
);

create table rate_limits (
  key           text primary key,
  window_start  timestamptz not null,
  count         integer not null
);

-- Functions ----------------------------------------------------------------------

-- SR-2026-0001, gap-free per calendar year (Europe/Sofia).
create function next_order_number() returns text
language plpgsql as $$
declare
  y integer := extract(year from (now() at time zone 'Europe/Sofia'))::integer;
  n integer;
begin
  insert into order_counters as c (year, last) values (y, 1)
  on conflict (year) do update set last = c.last + 1
  returning last into n;
  return format('SR-%s-%s', y, lpad(n::text, 4, '0'));
end;
$$;

-- Atomically re-checks stock, decrements counted stock and writes the order.
-- Prices are computed by the application from the database, never from the browser;
-- this function re-verifies each unit price against the current product price.
create function place_order(payload jsonb) returns table (order_id uuid, order_number text)
language plpgsql as $$
declare
  item        jsonb;
  p           products%rowtype;
  new_id      uuid;
  new_number  text;
begin
  for item in select * from jsonb_array_elements(payload -> 'items') loop
    select * into p from products where id = (item ->> 'product_id')::uuid for update;

    if not found or not p.is_visible then
      raise exception 'PRODUCT_UNAVAILABLE:%', item ->> 'product_id';
    end if;
    if p.stock_status = 'out_of_stock' then
      raise exception 'OUT_OF_STOCK:%', p.id;
    end if;
    if p.price_eur <> (item ->> 'unit_price_eur')::numeric then
      raise exception 'PRICE_CHANGED:%', p.id;
    end if;
    if p.stock_qty is not null then
      if p.stock_qty < (item ->> 'qty')::integer then
        raise exception 'OUT_OF_STOCK:%', p.id;
      end if;
      update products
         set stock_qty = stock_qty - (item ->> 'qty')::integer,
             stock_status = case when stock_qty - (item ->> 'qty')::integer = 0
                                 then 'out_of_stock' else stock_status end
       where id = p.id;
    end if;
  end loop;

  new_number := next_order_number();

  insert into orders (
    order_number, customer_name, phone, email, note, delivery_type,
    econt_city_id, econt_city_name, econt_post_code, econt_office_code, econt_office_name,
    address_json, subtotal_eur, shipping_eur, total_eur
  ) values (
    new_number,
    payload ->> 'customer_name',
    payload ->> 'phone',
    nullif(payload ->> 'email', ''),
    coalesce(payload ->> 'note', ''),
    payload ->> 'delivery_type',
    (payload ->> 'econt_city_id')::integer,
    payload ->> 'econt_city_name',
    payload ->> 'econt_post_code',
    payload ->> 'econt_office_code',
    payload ->> 'econt_office_name',
    payload -> 'address_json',
    (payload ->> 'subtotal_eur')::numeric,
    (payload ->> 'shipping_eur')::numeric,
    (payload ->> 'total_eur')::numeric
  ) returning id into new_id;

  insert into order_items (order_id, product_id, product_name, product_slug, options, custom_text, unit_price_eur, qty)
  select new_id,
         (i ->> 'product_id')::uuid,
         i ->> 'product_name',
         i ->> 'product_slug',
         coalesce(i -> 'options', '{}'::jsonb),
         coalesce(i ->> 'custom_text', ''),
         (i ->> 'unit_price_eur')::numeric,
         (i ->> 'qty')::integer
    from jsonb_array_elements(payload -> 'items') as i;

  insert into order_status_history (order_id, status, note) values (new_id, 'new', 'Поръчка от сайта');

  return query select new_id, new_number;
end;
$$;

-- Fixed-window limiter. Returns true when the call is allowed.
create function hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer) returns boolean
language plpgsql as $$
declare
  current_count integer;
begin
  insert into rate_limits as r (key, window_start, count) values (p_key, now(), 1)
  on conflict (key) do update
    set count = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                     then 1 else r.count + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                            then now() else r.window_start end
  returning count into current_count;
  return current_count <= p_limit;
end;
$$;

-- Sets sort_order = array position for categories or products in one statement.
create function reorder_rows(p_table text, p_ids uuid[]) returns void
language plpgsql as $$
begin
  if p_table not in ('categories', 'products', 'product_images') then
    raise exception 'reorder_rows: unsupported table %', p_table;
  end if;
  execute format(
    'update %I t set sort_order = x.ord - 1 from unnest($1) with ordinality as x(id, ord) where t.id = x.id',
    p_table
  ) using p_ids;
end;
$$;

-- Row level security ------------------------------------------------------------
-- The application talks to the database only with the service role (bypasses RLS).
-- Anonymous clients may read the visible catalogue and nothing else.
alter table categories           enable row level security;
alter table products             enable row level security;
alter table product_categories   enable row level security;
alter table product_images       enable row level security;
alter table orders               enable row level security;
alter table order_items          enable row level security;
alter table order_status_history enable row level security;
alter table order_counters       enable row level security;
alter table settings             enable row level security;
alter table rate_limits          enable row level security;

create policy "public reads visible categories" on categories
  for select to anon, authenticated using (is_visible);

create policy "public reads visible products" on products
  for select to anon, authenticated using (is_visible);

create policy "public reads links of visible products" on product_categories
  for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_id and p.is_visible));

create policy "public reads images of visible products" on product_images
  for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_id and p.is_visible));

-- No policies on orders, order items, history, counters, settings or rate limits: anon sees nothing.

-- Supabase grants new functions to anon/authenticated by default; only the server may call these.
revoke execute on function place_order(jsonb), hit_rate_limit(text, integer, integer),
  next_order_number(), reorder_rows(text, uuid[]) from public, anon, authenticated;
grant execute on function place_order(jsonb), hit_rate_limit(text, integer, integer),
  next_order_number(), reorder_rows(text, uuid[]) to service_role;

-- 3) SEED ----------------------------------------------------------------------
insert into settings (key, value) values
  ('free_shipping_threshold_eur', '80'),
  ('announcement', '""'),
  ('contact_phone', '"+359 896 680 066"'),
  ('contact_email', '"info@seraphe.bg"'),
  ('parcel_weight_kg', '0.2'),
  ('econt_sender', '{"name": "", "phone": "", "officeCode": "", "agent": ""}');
