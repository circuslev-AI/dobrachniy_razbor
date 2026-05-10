create extension if not exists "pgcrypto";

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  telegram_id text,
  username text,
  name text not null,
  marriage_status text not null,
  created_at timestamp default now()
);

create table if not exists pairs (
  id uuid primary key default gen_random_uuid(),
  partner_1_user_id uuid references users(id),
  partner_2_user_id uuid references users(id),
  partner_1_name text not null,
  partner_2_name text not null,
  invite_token text unique not null,
  status text not null,
  created_at timestamp default now(),
  completed_at timestamp
);

create table if not exists answers (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid references pairs(id) not null,
  user_id uuid references users(id) not null,
  partner_role text not null,
  question_id integer not null,
  block_id integer not null,
  value integer not null check (value between 1 and 5),
  created_at timestamp default now()
);

create table if not exists results (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid references pairs(id) not null,
  block_id integer not null,
  partner_1_avg numeric not null,
  partner_2_avg numeric not null,
  diff numeric not null,
  zone text not null
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid references pairs(id),
  user_id uuid references users(id),
  name text not null,
  contact text not null,
  interest_type text not null,
  status text default 'new',
  created_at timestamp default now()
);
