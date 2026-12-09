# SMART STRENGTH · Telegram Mini App

React, TypeScript, Vite, MUI и React Router. Приложение напрямую обращается к Accounts Service за сессией и к Smart Training Service за тренировочной программой. Подробности реализации, карта экранов и результаты проверок приведены в [отчёте об интеграции](INTEGRATION_REPORT.md).

## Запуск фронтенда

Из `apps/telegram-mini-app` скопируйте `.env.example` в `.env.local` и укажите адреса сервисов. Используйте Node.js 24, как в CI.

| Переменная | Назначение |
|---|---|
| `VITE_ACCOUNTS_API_URL` | Origin Accounts Service. `http://localhost:18081` подходит для настроенного локального SSH-туннеля |
| `VITE_TRAINING_API_URL` | Origin Smart Training Service. Стандартный локальный адрес `http://localhost:8080` |
| `VITE_API_BASE_URL` | Временное запасное имя для Accounts Service, которое использует существующая сборка Cloudflare |

Указывайте origin без `/api` и `/api/v1`. Vite подставляет значения при сборке. Все переменные `VITE_*` доступны в браузере.

```bash
npm ci
npm run dev -- --host localhost --port 5173 --strictPort
```

Вход выполняется при запуске Mini App через Telegram. Для теста на устройстве используйте свежий запуск через соответствующего бота, HTTPS-адрес фронтенда и доступные устройству HTTPS-адреса API. Accounts должен разрешать точный origin фронтенда. В сборке Cloudflare для тестового окружения требуется передать `VITE_TRAINING_API_URL` при запуске Vite.

## Изолированный запуск Smart Training

В `services/smart-training-service` скопируйте `.env.example` в `.env`, задайте пароль тестовой PostgreSQL и разрешите origin `http://localhost:5173` через `TRAINING_CORS_ALLOWED_ORIGIN`. Docker Compose по умолчанию слушает на loopback порты `8080` для REST и `5433` для PostgreSQL. Liquibase применяет миграции при старте.

Чтобы сохранить окружение отдельно, задайте имя проекта и, при необходимости, свободные порты через `APP_PORT` и `DB_PORT`.

```bash
docker compose -p smart-strength-integration up -d --build --wait
curl http://localhost:8080/api/exercises
```

Если выбран `APP_PORT=18080`, задайте `VITE_TRAINING_API_URL=http://localhost:18080`. Для браузера адрес в строке браузера должен совпадать с `TRAINING_CORS_ALLOWED_ORIGIN`, включая порт. Дополнительные параметры описаны в [README сервиса](../../services/smart-training-service/README.md).

Прямая работа с `X-User-Id` рассчитана на доверенное тестовое окружение. Перед публичным размещением Smart Training требуется серверная проверка JWT и соответствия UUID, а также HTTPS и CORS для согласованного origin.

## Проверки

```bash
npm run typecheck
npm run build
npm test
```

`npm run test:coverage` создаёт отчёт в `coverage/index.html`. Тесты React используют `jsdom` и подмену HTTP-ответов. Сквозная проверка ниже отправляет реальные HTTP-запросы к запущенному Smart Training, создаёт отдельного тестового пользователя и выполняет 27 тренировок. Тестовые данные остаются в изолированной базе.

```bash
node scripts/verify-smart-training.mjs http://127.0.0.1:8080
```
# Маркетплейс

Адреса Accounts и Marketplace настраиваются отдельно через `VITE_ACCOUNTS_API_URL` и `VITE_MARKETPLACE_API_URL`; образец находится в `.env.example`. Скопируйте его в `.env` перед локальным запуском. Покупки работают только в Telegram и требуют работающей серверной обработки платежей. Адрес фронтенда должен быть разрешён CORS на обоих сервисах.
