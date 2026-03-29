-- PostgreSQL DB initialization script for Online Bank
-- Complete schema with all tables, constraints, indices and demo data

drop type if exists application_status cascade;
create extension if not exists "pgcrypto";

-- Таблица ролей
drop table if exists roles cascade;
create table roles (
  id serial primary key,
  name text not null unique
);

insert into roles (id, name) values
  (1, 'client'),
  (2, 'employee')
on conflict (name) do nothing;

-- Таблица пользователей
drop table if exists users cascade;
create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  full_name text not null,
  birth_date date not null check (birth_date < CURRENT_DATE - interval '18 years'),
  role_id int not null references roles(id) on delete restrict,
  created_at timestamptz default now()
);

-- Индексы для пользователей
create index idx_users_email on users(email);
create index idx_users_role_id on users(role_id);

-- Статусы заявок
create type application_status as enum ('pending', 'approved', 'rejected', 'paid');

-- Таблица кредитных заявок
drop table if exists loan_applications cascade;
create table loan_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  amount numeric not null check (amount > 0),
  term_months int not null check (term_months > 0),
  monthly_income numeric not null check (monthly_income >= 0),
  existing_debt numeric not null default 0,
  purpose text not null,
  score numeric not null,
  recommended_amount numeric not null,
  recommended_term int not null,
  status application_status not null default 'pending',
  reject_reason text,
  created_at timestamptz default now()
);

-- Индексы для заявок
create index idx_loan_applications_user_id on loan_applications(user_id);
create index idx_loan_applications_status on loan_applications(status);
create index idx_loan_applications_created_at on loan_applications(created_at);

-- Таблица платежей по кредитам
drop table if exists loan_payments cascade;
create table loan_payments (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references loan_applications(id) on delete cascade,
  payment_amount numeric not null check (payment_amount > 0),
  paid_at timestamptz default now()
);

-- Индексы для платежей
create index idx_loan_payments_application_id on loan_payments(application_id);
create index idx_loan_payments_paid_at on loan_payments(paid_at);

-- Вставляем демо пользователей с явными ID ролей
insert into users (email, password_hash, full_name, birth_date, role_id) values
  ('employee@example.com', '$2a$10$uiXElzR0/iDPZexL14JcQOQqU/tY47NcDtMX1VcPeY5RUtGP4wCw6', 'Демо Сотрудник', '1985-05-20'::date, 2),
  ('client@example.com', '$2a$10$ZI7ZOb0E8KMS/LO4tKlkw.8hlxIknvVHbWkWq3OXYLJUHU5S9gKBu', 'Демо Клиент', '1990-01-15'::date, 1)
on conflict (email) do nothing;

-- Комментарии к таблицам
comment on table roles is 'Роли пользователей (client, employee)';
comment on table users is 'Пользователи системы';
comment on table loan_applications is 'Заявки на кредиты';
comment on table loan_payments is 'Платежи по кредитам';

-- Комментарии к столбцам
comment on column users.birth_date is 'Дата рождения (пользователь должен быть старше 18 лет)';
comment on column loan_applications.score is 'Кредитный рейтинг (0-100)';
comment on column loan_applications.recommended_amount is 'Рекомендуемая сумма кредита';
comment on column loan_applications.recommended_term is 'Рекомендуемый срок (месяцы)';
comment on column loan_applications.reject_reason is 'Причина отклонения заявки';
