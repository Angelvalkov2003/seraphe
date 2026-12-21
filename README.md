# Seraphè — сайт-каталог с поръчка

Next.js 16 (App Router) · Supabase · Cloudinary · Resend · Еконт. Заданието е в [`TASK.md`](TASK.md);
временните решения са в т. 16 там.

## Старт

```bash
npm install
cp .env.example .env.local   # попълни ключовете (виж TASK.md, т. 11)
npm run dev
```

Без ключове сайтът работи само за преглед: каталогът се чете от експорта на стария сайт
(`docs/old-site/`), поръчките не се приемат, а админът е изключен.

## База данни

Една миграция: `supabase/migrations/0001_init.sql` (drop + create; **изтрива всички данни**).
Пусни я в SQL Editor на Supabase, после:

```bash
npm run import            # категории, 47 продукта и снимките (в Cloudinary, ако има CLOUDINARY_URL)
npm run import -- --dry-run
npm run test:migration    # миграцията два пъти + поръчка, подправена цена, наличност (PGlite, без мрежа)
```

## Админ

`/admin` — само парола (`ADMIN_PASSWORD`; `ADMIN_SESSION_SECRET` поне 32 знака,
напр. `openssl rand -hex 32`). Смяната на паролата изписва всички устройства.

## Проверки

```bash
npm run lint
npm run typecheck
npm run build
```

## Еконт

`ECONT_ENV=demo` докато клиентката не даде своя акаунт. В demo товарителниците не са истински.
Подателят (име, упълномощено лице, телефон, офис) се настройва в Админ → Настройки.
