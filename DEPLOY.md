# 🚀 Развертывание MapsGuide

## Вариант 1: Fly.io (Рекомендуется - совсем бесплатно)

### Установка
```bash
# Скачай CLI: https://fly.io/docs/hands-on/install-flyctl/
# Или через Chocolatey (Windows):
choco install flyctl

# Или через brew (macOS):
brew install flyctl
```

### Деплой
```bash
cd mapsguide
flyctl auth login          # Создай аккаунт (бесплатный)
flyctl launch              # Следуй инструкциям
```

✅ Готово! Fly.io даст тебе URL типа: `https://mapsguide-xxx.fly.dev`

---

## Вариант 2: Render.com

1. Перейди на https://render.com
2. Нажми "New +" → "Web Service"
3. Выбери "Build and deploy from Git repository"
4. Подключи GitHub репо
5. Выбери ветку `main`
6. Render автоматически найдет `render.yaml` и развернет

✅ Готово! Render даст URL типа: `https://mapsguide-xxx.onrender.com`

---

## Вариант 3: Railway.app

1. Перейди на https://railway.app
2. Нажми "New Project" → "GitHub Repo"
3. Выбери `mapsguide` репо
4. Railway автоматически найдет `Procfile` и развернет

✅ Готово! Railway даст URL типа: `https://mapsguide-xxx.railway.app`

---

## Вариант 4: Vercel + Render

- **Frontend (Vercel)**: https://vercel.com
  - Импортируй репо
  - Выбери папку `frontend`
  
- **Backend (Render)**: https://render.com
  - Импортируй репо
  - Выбери `Start Command`: `node backend/server.js`
  - Используй URL бэкенда в frontend переменных окружения

---

## Переменные окружения

Если нужны (например, для API ключей):
- На Fly.io: `flyctl secrets set KEY=value`
- На Render/Railway: добавь в Dashboard → Environment Variables

---

## Мониторинг

Когда хостинг развернет:
1. Проверь логи на хостинге
2. Открой URL в браузере
3. Проверь консоль браузера (F12) на ошибки
4. Проверь Network вкладку — backend должен отвечать на `/api/search`

---

## Дебаг

Если что-то не работает:
```bash
# Локально проверь
npm run dev

# Проверь структуру проекта
ls -la
# Должны быть:
# - backend/
# - frontend/
# - places.json
# - Dockerfile / fly.toml / render.yaml / Procfile
```

---

## Проблемы и решения

### "Build failed"
- Проверь что Node.js версия >= 18
- Убедись что все `package.json` файлы на месте

### "Frontend не грузится"
- Проверь что backend URL правильный в `src/api.ts`
- Добавь CORS хедеры (уже добавлены в `server.js`)

### "API отвечает 404"
- Проверь что бэкенд запустился на правильном порту
- Смотри логи хостинга

---

Удачи! 🎉
