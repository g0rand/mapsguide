# 🚂 Развертывание на Railway.app

## Быстрый старт

1. Перейди на https://railway.app/
2. Нажми **Sign Up** → выбери GitHub/Email
3. Создай **New Project** → выбери **Deploy from GitHub repo**
4. Выбери `g0rand/mapsguide` репо
5. Railway автоматически найдет `Procfile` и запустит приложение

## Результат

- **Frontend**: автоматически на том же хосте (нужно выбрать основную папку = backend)
- **Backend**: на Railway

## Переменные окружения

Если нужны, добавь в Railway Dashboard:
- `PORT` = 3001 (обычно автоматически)
- `NODE_ENV` = production

## Готово!

Railway даст тебе URL типа: `https://mapsguide-prod.up.railway.app`
