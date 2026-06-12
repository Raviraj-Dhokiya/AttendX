# AttendX – Smart Attendance Management System

A production-quality full-stack attendance management system for colleges and universities.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS v3 |
| Backend | Node.js + Express.js + Socket.io |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcrypt |
| QR | qrcode (server) + html5-qrcode (client) |

## Default Login Credentials

After running the seed script:

| Role | Email | Password |
|---|---|---|
| Admin | admin@attendx.com | Admin@123 |
| Faculty | faculty@attendx.com | Faculty@123 |
| Student | student@attendx.com | Student@123 |

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Backend Setup

```bash
cd backend
npm install
# Configure environment
cp .env.example .env
# Edit .env with your settings

# Run the seed script to populate demo data
npm run seed

# Start the development server
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api

## Environment Variables (backend/.env)

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/attendx
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
SKIP_GPS_CHECK=true          # Set to false in production
DEFAULT_LAT=19.0760          # Default classroom latitude
DEFAULT_LNG=72.8777          # Default classroom longitude
```

## Features

### Admin Portal
- Dashboard with stats and charts
- Student CRUD management
- Faculty CRUD management
- Department management
- Subject management with faculty assignment
- Timetable management with classroom GPS coordinates
- Analytics (subject-wise, student risk levels)
- Report generation (PDF, CSV, Excel)
- Leave request review

### Faculty Portal
- Dashboard with today's stats
- Create attendance sessions
- Dynamic QR code generation (auto-refreshes every 60s)
- Real-time attendance tracking via Socket.io
- Past sessions history
- Leave request review

### Student Portal
- Dashboard with attendance stats and shortage alerts
- QR code scanner (html5-qrcode + GPS verification)
- Attendance history with filters
- Subject enrollment view
- Leave application management

## Security Features
- JWT authentication with role-based access control
- bcrypt password hashing (12 rounds)
- Helmet HTTP headers
- CORS protection
- Rate limiting (20 req/15min on auth routes)
- MongoDB injection prevention
- XSS protection
- Input sanitization

## GPS Verification
The system uses the Haversine formula to verify student proximity to the classroom. Set `SKIP_GPS_CHECK=true` in `.env` for local development testing.

## Folder Structure

```
AttendX/
├── backend/
│   ├── config/           # Database connection
│   ├── controllers/      # Route handlers
│   ├── middlewares/      # Auth, error handling
│   ├── models/           # Mongoose schemas (9 models)
│   ├── routes/           # Express routers
│   ├── services/         # QR, notification services
│   ├── utils/            # GPS Haversine utility
│   ├── seed/             # Database seed script
│   └── server.js         # Entry point
│
└── frontend/
    └── src/
        ├── api/          # Axios API calls
        ├── components/   # Reusable UI components
        │   ├── common/   # Modal, Badge, Input, etc.
        │   └── layout/   # Sidebar, Header, Layout
        ├── contexts/     # Auth, Socket contexts
        ├── pages/        # Admin, Faculty, Student pages
        ├── routes/       # Protected route guards
        └── App.jsx       # Router setup
```
