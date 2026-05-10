# Добрачный мини-разбор пары (Telegram Mini App MVP)

MVP Telegram Mini App для проверки гипотезы: первый партнёр проходит мини-тест, приглашает второго, после двух прохождений показывается мягкая карта зон внимания и форма заявки на полный разбор.

## Стек

- React + Vite + TypeScript
- CSS (без тяжёлых UI-библиотек)
- Supabase (или demo-mode через localStorage)

## Локальный запуск

1. Установите зависимости:

```bash
npm install
```

2. Запустите dev-сервер:

```bash
npm run dev
```

3. Откройте адрес из терминала (обычно `http://localhost:5173`).

## Env-переменные

Создайте `.env` в корне проекта:

```bash
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
VITE_TELEGRAM_BOT_USERNAME=YOUR_BOT_USERNAME
```

Если `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` не заданы, приложение работает в demo-mode и показывает предупреждение на стартовом экране.

Если `VITE_TELEGRAM_BOT_USERNAME` не задан, используется `your_bot_username`.

## Подключение Supabase

1. Создайте проект в Supabase.
2. Выполните SQL из `supabase/schema.sql`.
3. Вставьте `Project URL` и `anon public key` в `.env`.
4. Перезапустите dev-сервер.

## Deploy на Vercel

1. Загрузите проект в GitHub.
2. В Vercel: **New Project** -> выберите репозиторий.
3. Framework preset: `Vite`.
4. Добавьте env-переменные:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_TELEGRAM_BOT_USERNAME`
5. Deploy.

## Подключение Mini App в BotFather

1. Создайте бота через [@BotFather](https://t.me/BotFather), если его ещё нет.
2. Выполните команду `/newapp` (или настройте Web App у существующего бота).
3. Укажите публичный URL приложения (Vercel URL).
4. Для deep-link используйте формат:
   - `https://t.me/<bot_username>/app?startapp=pair_<invite_token>`
5. Убедитесь, что `VITE_TELEGRAM_BOT_USERNAME` совпадает с username бота без `@`.

## Скрипты

- `npm run dev` — запуск в разработке
- `npm run build` — production build
- `npm run preview` — локальный просмотр production build
- `npm run typecheck` — проверка TypeScript
