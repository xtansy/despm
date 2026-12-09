# DesPM

Прототип подсистемы управления процессом проектирования для КБ мебельного предприятия: процедуры и зависимости, назначение исполнителей, контроль сроков, оценка рисков по продукционным правилам.

Стек: React, TypeScript, Vite, Mantine (frontend); NestJS, SQLite (backend).

## Запуск

```
cd backend && npm install && npm run build && node dist/main.js   # :3000
cd frontend && npm install && npm run dev                          # :5173
```

База `backend/data/despm.db` создаётся при первом запуске из `schema.sql` и `seed.sql`.

## Демо без бэкенда

Запросы к `/api` перехватывает Service Worker (MSW), данные хранятся в `localStorage`. Используется для публикации на GitHub Pages.

```
cd frontend && npm run dev:demo
cd frontend && VITE_BASE=/despm/ npm run build:demo
```

## Сборка и проверки

```
npm run install:all
npm run build
cd backend && npx vitest run
cd frontend && npm run lint
```
