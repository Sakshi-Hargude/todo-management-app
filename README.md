# Taskly todo app (React + Express + MySQL)

## Requirements
- Node.js and npm
- MySQL Server installed and running

## 1. Create the database
Open `database/todo_db/schema.sql` in MySQL Workbench and execute the script. It creates the `todo_db` database and its `tasks` table.

## 2. Configure and start the backend
From the project root, run:

```powershell
Copy-Item backend/.env.example backend/.env
```

Edit `backend/.env` and set `DB_PASSWORD` to your MySQL password. Then:

```powershell
cd backend
npm install
npm run dev
```

The API runs at `http://localhost:5000`. Open `http://localhost:5000/api/health`; it should return `{"status":"ok","database":"connected"}`.

## 3. Start the frontend
Open a second terminal at the project root:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal (usually `http://localhost:5173`). The app supports adding, editing, completing, deleting, filtering, and searching tasks. Tasks are stored in MySQL through the Express API.
