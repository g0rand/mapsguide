# 🗺️ MapsGuide — Быстрый Старт

## Требования
- **Node.js** 18+ (скачай с https://nodejs.org/)
- **Git** (для клонирования репозитория)

## Для Windows

### Способ 1️⃣ — PowerShell скрипт (рекомендуется)

1. Клонируй репозиторий:
```bash
git clone <repo-url>
cd mapsguide
```

2. Запусти скрипт (прямой клик или в PowerShell):
```powershell
.\START.ps1
```

Если вылезет ошибка `cannot be loaded because running scripts is disabled`:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Затем снова запусти `START.ps1`.

3. Открой браузер: http://localhost:5173/

---

### Способ 2️⃣ — Два терминала (npm)

1. Клонируй репозиторий:
```bash
git clone <repo-url>
cd mapsguide
```

2. **Первый терминал** — Backend:
```bash
npm run dev:backend
```

3. **Второй терминал** — Frontend:
```bash
cd frontend
npm run dev -- --port 5173 --strictPort
```

4. Открой браузер: http://localhost:5173/

---

## Для macOS / Linux

1. Клонируй репозиторий:
```bash
git clone <repo-url>
cd mapsguide
```

2. **Первый терминал** — Backend:
```bash
npm run dev:backend
```

3. **Второй терминал** — Frontend:
```bash
npm run dev:frontend -- --port 5173 --strictPort
```

4. Открой браузер: http://localhost:5173/

---

## Порты

- **Frontend**: http://localhost:5173/ ← Сюда заходи!
- **Backend API**: http://localhost:3001/

---

## Решение проблем

### Порт уже занят
Если получишь ошибку `port already in use`:
```bash
# Windows
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :5173
kill -9 <PID>
```

### npm install не работает
Проверь версию Node.js:
```bash
node --version  # должна быть 18+
npm --version
```

### Vite не обновляет страницу
Просто перезагрузи браузер (F5 или Ctrl+R)

---

## Структура проекта

```
mapsguide/
├── backend/          # Express API сервер
│   ├── server.js     # Главный файл
│   ├── places.js     # Логика поиска мест
│   └── package.json
├── frontend/         # React + Vite приложение
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── components/
│   └── package.json
└── places.json       # База с местами
```

---

Если что-то не работает — проверь консоль браузера (F12) и логи терминала! 🚀
