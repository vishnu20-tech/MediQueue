# MediQueue – Smart Healthcare Appointment & Queue Management System

MediQueue is a full-stack healthcare appointment and queue management application built using the MERN stack. It helps patients book doctor appointments, manage schedules, and track their queue status while providing doctors and administrators with dedicated dashboards to manage healthcare operations.

## Features

### Patient
- Register and log in securely.
- Browse and search available doctors.
- View doctor profiles and consultation details.
- Book appointments based on available schedules.
- View and manage appointments.
- Track appointment queue status.
- Receive notifications.

### Doctor
- Access a dedicated doctor dashboard.
- Manage availability and appointment schedules.
- View and manage patient appointments.
- Manage appointment and queue statuses.
- Track patient queues.

### Admin
- Access an administrative dashboard.
- Manage doctors and doctor accounts.
- View and manage appointments.
- Monitor platform statistics.

### Additional Features
- Role-based authentication and authorization.
- JWT authentication using HTTP-only cookies.
- Real-time updates using Socket.IO.
- MongoDB database integration.
- Image upload integration using Cloudinary.
- Backend API testing using Jest and Supertest.

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs, HTTP-only cookies |
| Real-time Communication | Socket.IO |
| Image Upload | Cloudinary |
| API Testing | Jest, Supertest |
| Version Control | Git, GitHub |

## Project Structure

```text
MediQueue/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── socket/
│   ├── tests/
│   ├── utils/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── frontend/
│   └── smartHealth/
│       ├── public/
│       ├── src/
│       │   ├── components/
│       │   ├── context/
│       │   └── pages/
│       ├── package.json
│       └── vite.config.js
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB
- Git

### 1. Clone the repository

```bash
git clone https://github.com/vishnu20-tech/MediQueue.git
cd MediQueue
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder and configure the required environment variables:

```env
PORT=3000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173

ADMIN_NAME=your_admin_name
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_admin_password

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend/smartHealth
npm install
```

Create a `.env` file inside `frontend/smartHealth`:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

The application will be available at:

- Frontend: http://localhost:5173
- Backend: http://localhost:3000

## Testing

The backend test suite uses Jest and Supertest.

Run the tests from the backend directory:

```bash
npm test
```

## Screenshots

Screenshots of the application will be added here.

## Future Improvements

- Enhance analytics and reporting.
- Improve appointment reminders.
- Add more advanced queue management features.
- Expand notification capabilities.

## Author

**Vishnu Edugottu**

- GitHub: https://github.com/vishnu20-tech
- LinkedIn: https://linkedin.com/in/vishnuedugottu

---

Built as a full-stack healthcare management project using the MERN stack.