# Zonexx Media CMS

A professional full-stack Media Management and Digital Signage Control System. This platform integrates with the **VNNOX v2 API** (by NovaStar) to manage, schedule, and publish media content to LED screens and media players.

## 🚀 Features

- **Media Management**: Upload and manage media assets via Cloudinary.
- **VNNOX Integration**: Full synchronization with VNNOX v2 for program listing and publishing.
- **Device Diagnosis**: Real-time status monitoring and hardware diagnosis for connected players.
- **Automated Scheduling**: Create and manage schedules for content playback.
- **Modern UI**: Sleek, responsive dashboard built with React 19 and Vite.
- **Secure Backend**: Express-based REST API with JWT authentication and MongoDB storage.

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 19 (Vite)
- **Routing**: React Router Dom 7
- **Icons**: Lucide React
- **Styling**: Vanilla CSS (Modern design)

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose)
- **File Handling**: Multer & Cloudinary
- **API Client**: Axios

## 📦 Project Structure

```text
/
├── backend/          # Express API server
│   ├── src/          # Source code
│   └── data/         # Local data/JSON storage
├── frontend/         # React dashboard
│   ├── src/          # UI components and logic
│   └── public/       # Static assets
└── .gitignore        # Git ignore rules
```

## ⚙️ Setup Instructions

### Prerequisites
- Node.js (v18+)
- MongoDB Atlas account or local instance
- VNNOX API Credentials (AppKey & AppSecret)
- Cloudinary Account

### 1. Backend Setup
```bash
cd backend
npm install
# Create a .env file based on .env.example
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## 🔑 Environment Variables

Create a `.env` file in the `backend` directory with the following keys:

- `PORT`: Server port (default 5000)
- `MONGO_DB_URL`: Your MongoDB connection string
- `VNNOX_APP_KEY`: Your VNNOX App Key
- `VNNOX_APP_SECRET`: Your VNNOX App Secret
- `ClAUDINARY_KEY_NAME`: Cloudinary cloud name
- `ClAUDINARY_API_KEY`: Cloudinary API key
- `ClAUDINARY_API_Secret`: Cloudinary API secret
- `JWT_SECRET`: Secret key for token generation

## 📄 License

This project is licensed under the ISC License.
