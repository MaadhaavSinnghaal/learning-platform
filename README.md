# 🎓 Learning Platform

An interactive, AI-powered digital learning platform designed to make education more accessible, personalized, and engaging. Students can explore subjects, study structured lessons, attempt quizzes, track their learning progress, and receive personalized study recommendations. Administrators can manage educational content and use AI to generate new lessons and assessments.

The platform combines a React-based frontend with a Node.js and Express backend, MySQL for structured application data, and AI-powered content generation using Groq.

---

## ✨ What You Get

### For Students

1. **Student Dashboard** – A centralized dashboard displaying learning progress, completed lessons, and quiz performance.
2. **Subject Library** – Browse available subjects, topics, and their associated lessons.
3. **Interactive Lessons** – Access structured educational content and mark lessons as completed.
4. **Quizzes and Assessments** – Attempt multiple-choice quizzes, submit answers, and view scores.
5. **Learning Progress Tracking** – Monitor completed lessons and overall learning progress.
6. **AI Study Recommendations** – Receive personalized learning suggestions based on quiz performance and lesson progress.

### For Administrators

1. **Admin Dashboard** – Manage educational content and administrative activities.
2. **AI Lesson Generation** – Generate new lessons and multiple-choice questions using AI.
3. **Content Review System** – Review AI-generated lesson drafts before approving them.
4. **Subject and Topic Management** – Organize educational content into subjects, topics, and lessons.
5. **Automation Logs** – Monitor background recommendation and content-generation activities.

---

## 🤖 How AI-Powered Learning Works

The platform integrates the Groq API to support AI-assisted educational content generation and personalized learning recommendations.

### AI Lesson Generation

```text
Administrator selects a topic
          |
          v
AI receives subject and topic details
          |
          v
Groq generates lesson content
          |
          v
Multiple-choice questions are generated
          |
          v
Generated content is validated
          |
          v
Draft is saved for administrator review
          |
          v
Administrator approves the content
          |
          v
Lesson becomes available to students
```

### Personalized Study Recommendations

The recommendation system uses student quiz results and lesson completion data to generate personalized study suggestions.

It identifies weaker learning areas and provides actionable advice to help students improve.

---

## ⚙️ How the Platform Works

```text
Student / Administrator
          |
          v
React + Vite Frontend
          |
          v
Node.js + Express Backend
          |
          +----------------------+
          |                      |
          v                      v
      MySQL Database         Groq AI API
          |                      |
          v                      v
 Student Progress          AI-Generated
 Quiz Results               Learning Content
 Lessons                    Recommendations
          |
          v
   Updated Dashboard
```

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend user interface |
| Vite | Frontend development and build tool |
| JavaScript | Application logic |
| CSS | Styling and responsive layouts |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MySQL | Relational database |
| Firebase | Authentication and Firestore integration |
| Groq API | AI-powered lesson generation and recommendations |
| JWT | Backend authentication |
| bcryptjs | Password hashing |
| node-cron | Scheduled background tasks |
| Nodemailer | Email functionality |

---

## 📂 Project Structure

```text
learning-platform/
│
├── public/
│
├── src/
│   ├── components/
│   │   └── ProtectedRoute.jsx
│   │
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Signup.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Subjects.jsx
│   │   ├── SubjectDetail.jsx
│   │   ├── Lesson.jsx
│   │   ├── Quiz.jsx
│   │   └── Admin.jsx
│   │
│   ├── assets/
│   ├── App.jsx
│   ├── App.css
│   ├── api.js
│   └── firebase.js
│
├── server/
│   ├── index.js
│   ├── ai.js
│   ├── admin.js
│   ├── quiz.js
│   ├── subjects.js
│   ├── recommendations.js
│   ├── reminders.js
│   │
│   └── *.sql
│
├── index.html
├── package.json
├── vite.config.js
├── eslint.config.js
└── README.md
```

---

## 📋 Requirements

Before running the project, make sure you have:

- Node.js and npm installed.
- MySQL Server installed and running.
- A Groq API key for AI-powered functionality.
- Firebase project credentials for the configured Firebase services.
- A code editor such as Visual Studio Code.

---

## 🚀 Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/MaadhaavSinnghaal/learning-platform.git
cd learning-platform
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd server
npm install
cd ..
```

### 4. Configure the Database

1. Start your MySQL server.
2. Create a database for the Learning Platform.
3. Import the SQL schema and setup files provided in the `server/` directory.
4. Configure the database connection in the backend environment variables.

### 5. Configure Environment Variables

Create a `server/.env` file:

```env
PORT=5000

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=your_database_name

JWT_SECRET=your_secure_jwt_secret

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_supported_groq_model
```

Add the Firebase configuration values required by the frontend in the root `.env` file using the `VITE_` variable names referenced in `src/firebase.js`.

**Important:** Never upload actual API keys, database passwords, JWT secrets, or private credentials to GitHub.

### 6. Start the Backend Server

Open a terminal:

```bash
cd server
node index.js
```

### 7. Start the Frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

---

## 🔐 Security

The project includes several security-related mechanisms:

- Password hashing using bcryptjs.
- JWT-based backend authentication.
- Protected frontend routes.
- Authenticated API endpoints.
- Environment variables for sensitive configuration.
- Parameterized MySQL queries.

Keep all private credentials outside version control.

---

## 🚧 Future Enhancements

- Advanced learning analytics and visual progress reports.
- More interactive assessments and question types.
- Expanded AI-powered learning assistance.
- Course enrollment and personalized learning paths.
- Improved mobile experience.
- More comprehensive administrator controls.

---

## 📌 Project Status

**Under Development** 🚧

The platform is actively being developed, with ongoing improvements to its learning experience, AI-powered functionality, and administrative features.

---

## 👨‍💻 Author

**Madhav Singhal**

GitHub: [@MaadhaadhaavSinnghaal](https://github.com/MaadhaadhaavSinnghaal)

Project Repository: [Learning Platform](https://github.com/MaadhaadhaavSinnghaal/learning-platform)

---

⭐ If you find this project interesting, consider giving the repository a star!

**Learning Platform — Learn Smarter. Grow Further.**
