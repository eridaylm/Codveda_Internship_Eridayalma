# TaskZen — Full-Stack CRUD App with Authentication

A modern full-stack task management application with user authentication built with Node.js, Express, MongoDB, and Vanilla JavaScript.

## Project Structure

```
Task_1_and_2_FullStack_Auth/
├── backend/
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── middleware/
│   │   └── auth.js            # JWT authentication middleware
│   ├── models/
│   │   ├── User.js            # User schema (bcrypt hashing)
│   │   └── Task.js            # Task schema (with user ownership)
│   ├── routes/
│   │   ├── auth.js            # POST /register, POST /login, GET /me
│   │   └── tasks.js           # GET, POST, PUT, DELETE /tasks
│   ├── .env                   # Environment variables (dev)
│   ├── .env.example           # Environment template
│   ├── package.json           # Dependencies
│   └── server.js              # Express entry point
│
└── frontend/
    ├── index.html             # Single-page app (Login, Register, Dashboard)
    ├── style.css              # Modern dark-theme styles
    └── app.js                 # Vanilla JS app logic (fetch API + localStorage)
```

## Prerequisites

- **Node.js** v18+ — [https://nodejs.org](https://nodejs.org)
- **MongoDB** — Local install or [MongoDB Atlas](https://www.mongodb.com/atlas) free cluster

## Getting Started

### 1. Setup Backend

```bash
cd backend
npm install
```

### 2. Configure Environment

Edit the `.env` file (already created with defaults):

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/taskzen_db
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=7d
```

> For MongoDB Atlas, replace `MONGO_URI` with your connection string.

### 3. Start MongoDB

If using local MongoDB:
```bash
mongod
```

### 4. Start Backend Server

```bash
npm run dev     # with nodemon (auto-reload)
# or
npm start       # production mode
```

You should see:
```
[Server] TaskZen API running on http://localhost:5000
[DB] MongoDB connected: localhost
```

### 5. Open Frontend

Open `frontend/index.html` directly in your browser, or use a Live Server extension in VS Code.

> The frontend connects to `http://localhost:5000/api` by default.

## API Endpoints

### Auth Routes (Public)
| Method | Endpoint           | Description          |
|--------|--------------------|----------------------|
| POST   | `/api/auth/register` | Create new account |
| POST   | `/api/auth/login`    | Login & get JWT    |
| GET    | `/api/auth/me`       | Get current user (protected) |

### Task Routes (Protected — requires Bearer token)
| Method | Endpoint           | Description              |
|--------|--------------------|--------------------------|
| GET    | `/api/tasks`       | Get all user's tasks     |
| GET    | `/api/tasks/:id`   | Get single task          |
| POST   | `/api/tasks`       | Create new task          |
| PUT    | `/api/tasks/:id`   | Update task              |
| DELETE | `/api/tasks/:id`   | Delete task              |

## Features

- User registration with bcrypt password hashing (salt rounds: 12)
- JWT-based authentication with configurable expiry
- Full CRUD operations with ownership-based access control
- Priority levels (Low / Medium / High)
- Task filtering (All / Active / Done)
- Responsive dark-theme UI with FontAwesome icons
- Password visibility toggle
- Auto-login on page reload if token exists
- Edit modal with pre-filled data
- Stats dashboard (Total / Completed / Pending)
