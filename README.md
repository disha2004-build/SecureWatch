# 🛡️ SecureWatch – Cybersecurity Monitoring Dashboard

SecureWatch is a web-based cybersecurity monitoring dashboard designed to monitor security events, identify suspicious login activities, investigate potential threats, and manage security alerts through a centralized interface.

The application provides security event visualization, failed login tracking, threat severity classification, and alert management to help users understand and investigate suspicious activities.

## 🚀 Features

- **Security Dashboard:** View security statistics and activity summaries.
- **Failed Login Monitoring:** Track failed login attempts.
- **Threat Detection:** Identify suspicious login activity based on event patterns.
- **Severity Classification:** Categorize threats as LOW, MEDIUM, and HIGH.
- **Alert Management:** Acknowledge, resolve, and reopen security alerts.
- **IP Investigation:** Investigate suspicious IP addresses and associated usernames.
- **Search and Filtering:** Search events and filter alerts by severity and status.
- **Data Visualization:** Interactive charts for security activity and threat distribution.
- **CSV Export:** Export security event records for further analysis.

## 🛠️ Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | MySQL |
| HTTP Requests | Fetch API |
| Charts | Recharts |
| Icons | Lucide React |
| Version Control | Git, GitHub |

## 📂 Project Structure

```text
SecureWatch/
│
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── mysql.js
│   ├── models/
│   │   └── SecurityEvent.js
│   ├── routes/
│   │   └── SecurityRoutes.js
│   ├── server.js
│   ├── package.json
│   └── testEvent.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
└── .gitignore
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/disha2004-build/SecureWatch.git
cd SecureWatch
```

### 2. Backend Setup

Open a terminal:

```bash
cd backend
npm install
```

Configure your MySQL database connection using your local environment variables.

Create a MySQL database named:

```sql
CREATE DATABASE securewatch;
```

Ensure the required database tables are created before starting the backend.

Start the backend server:

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## 🔗 API Endpoints

Base URL: `http://localhost:5000/api/security-events`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Retrieve security events |
| POST | `/` | Record a security event |
| GET | `/stats` | Retrieve dashboard statistics |
| GET | `/alerts` | Retrieve security alerts |
| GET | `/alerts/:ip/:username/attempts` | Investigate login attempts |
| PATCH | `/alerts/:ip/:username/status` | Update alert status |
| GET | `/export` | Export events as CSV |

## 📊 Dashboard Modules

1. **Overview:** Displays security statistics and visual reports.
2. **Threat Alerts:** Displays suspicious activities and their severity.
3. **Event Log:** Displays recorded security events.
4. **Investigation:** Provides details of failed login attempts associated with an IP address and username.

## 🔐 Security Note

SecureWatch currently processes security events submitted to its backend API. It is a portfolio monitoring project and does not independently capture live network traffic.

Database credentials and other sensitive configuration values should be stored in environment variables and never committed to GitHub.

## 🎯 Project Objective

The objective of SecureWatch is to demonstrate how a centralized cybersecurity monitoring interface can help visualize security events, identify suspicious login patterns, investigate potential threats, and manage security alerts.

## 👩‍💻 Author

**Disha Poojary**

MCA Student | Cybersecurity Enthusiast

GitHub: [disha2004-build](https://github.com/disha2004-build)

---

⭐ If you find this project interesting, feel free to explore the repository!
