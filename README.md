# PRAVIX – Project & Workforce Management System

PRAVIX is a full-stack web application designed to simplify project management, employee coordination, task allocation, and time tracking. It provides separate experiences for administrators and employees, helping teams manage their daily workflows through a centralized platform.

The application uses **Angular 21** for the frontend, **Node.js and Express.js** for the backend, and **MongoDB** for data storage.

## Key Features

### Authentication & Authorization
- Secure user authentication using JSON Web Tokens (JWT).
- HTTP-only cookie-based authentication.
- Role-based access control for administrators and employees.
- Protected application routes.
- Employee invitation and account acceptance workflow.
- Active account verification.

### Admin Dashboard
- Centralized administrative dashboard.
- Employee management.
- Project creation and management.
- Task assignment and monitoring.
- Workforce and activity overview.

### Employee Dashboard
- Personalized employee dashboard.
- View assigned tasks and project details.
- Manage task-related activities.
- Track working time.
- Access relevant employee information.

### Project & Task Management
- Create and manage projects.
- Assign tasks to employees.
- Monitor task progress and status.
- Organize work across different projects.

### Time Tracking
- Track employee working sessions.
- Start and manage active timers.
- Record time spent working.
- Monitor employee time-tracking activity.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Angular 21, TypeScript, HTML, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| API | RESTful APIs |
| Development Tools | Git, GitHub, VS Code |

## System Architecture

PRAVIX follows a client-server architecture.

```text
                 ┌──────────────────────┐
                 │      Angular 21      │
                 │      Frontend        │
                 │                      │
                 │  Admin Dashboard     │
                 │  Employee Dashboard  │
                 └──────────┬───────────┘
                            │
                       HTTP Requests
                       REST APIs
                            │
                 ┌──────────▼───────────┐
                 │    Express.js API   │
                 │                      │
                 │ Authentication      │
                 │ Authorization       │
                 │ Controllers          │
                 │ Middleware           │
                 └──────────┬───────────┘
                            │
                         Mongoose
                            │
                 ┌──────────▼───────────┐
                 │       MongoDB        │
                 │                      │
                 │ Users                │
                 │ Projects             │
                 │ Tasks                │
                 │ Invitations          │
                 │ Time Tracking        │
                 └──────────────────────┘
```

## Database Design

PRAVIX uses MongoDB as its primary database and Mongoose for schema definition, validation, and database operations.

The application uses separate collections to organize its data:

| Collection / Model | Purpose |
|---|---|
| User | Stores user accounts, roles, and employee information. |
| Project | Stores project information and related details. |
| Task | Stores tasks, assignments, priorities, and statuses. |
| Invitation | Manages employee invitation workflows. |
| Time Tracking | Records employee working sessions and time entries. |

The models are structured to support relationships between users, projects, tasks, and time-tracking records.

## REST API Integration

The Angular frontend communicates with the Express.js backend through REST APIs.

The backend is organized into separate modules for:

- **Routes:** Define API endpoints.
- **Controllers:** Handle application logic and HTTP responses.
- **Models:** Define MongoDB schemas.
- **Middleware:** Handle authentication and authorization.
- **Configuration:** Manage database and environment configuration.

Authentication-protected endpoints validate the user's session, while role-based middleware controls access to authorized resources.

## Project Structure

```text
PRAVIX/
│
├── client/                       # Angular frontend
│   ├── src/
│   │   └── app/
│   │       ├── core/
│   │       │   ├── guards/
│   │       │   └── services/
│   │       └── features/
│   │           ├── auth/
│   │           ├── admin/
│   │           └── employee/
│   ├── angular.json
│   └── package.json
│
├── server/                       # Node.js backend
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── utils/
│   ├── package.json
│   └── server.js
│
├── .gitignore
└── README.md
```

## Getting Started

Follow these steps to run PRAVIX locally.

### 1. Prerequisites

Make sure you have installed:

- Node.js and npm
- MongoDB or a MongoDB Atlas account
- Git
- A code editor such as Visual Studio Code

### 2. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Pravix
```

### 3. Set Up the Backend

Navigate to the server directory:

```bash
cd server
npm install
```

Create a `.env` file in the server directory and configure the environment variables required by the backend.

Typical configuration includes:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:4200
```

Add any other variables required by your server configuration, such as administrator setup credentials.

Start the backend:

```bash
npm run dev
```

The backend should be available at:

```text
http://localhost:5000
```

### 4. Set Up the Frontend

Open another terminal and navigate to the client directory:

```bash
cd client
npm install
```

Start the Angular development server:

```bash
npx ng serve
```

The frontend should be available at:

```text
http://localhost:4200
```

### 5. Access the Application

Open your browser and visit:

```text
http://localhost:4200
```

Ensure the backend and MongoDB connection are running before using the application.

## Security Considerations

PRAVIX incorporates several security mechanisms:

- JWT-based authentication.
- HTTP-only authentication cookies.
- Password hashing using bcrypt.
- Role-based authorization.
- Protected frontend routes.
- Backend authentication middleware.
- Environment variables for sensitive configuration.
- Account activity validation.

**Important:** Never commit your actual `.env` file, database credentials, or JWT secrets to GitHub.

## Future Improvements

Potential enhancements include:

- Advanced analytics and reporting.
- Real-time notifications.
- Enhanced project performance dashboards.
- Advanced employee productivity reports.
- Additional workflow automation.

## Author

**Suyash Saxena**

Computer Engineering Student | Full-Stack Developer

---

*PRAVIX – Bringing projects, people, and productivity together.*
