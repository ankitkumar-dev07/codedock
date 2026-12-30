# 🧑‍💻 CodeDock — AI-Powered Browser Code Editor

**Write code. See it live. Understand it better.**

CodeDock is a browser-based code editor that lets users create projects, edit files, preview web pages instantly and get help from an AI assistant.

Built with React, Node.js, Express and MongoDB, it brings an editor, secure accounts, live preview and AI assistance into one platform.

🔗 **[Live Demo](https://codedock-wxz7.onrender.com)** *(free hosting, so the first load may take up to a minute)*

---

## ✨ Key Features

- **Projects & Files** — Create, save and delete projects and files.
- **Code Editor** — Monaco Editor, the editor that powers VS Code.
- **Live Preview** — Run HTML, CSS and JavaScript in a sandboxed frame.
- **AI Assistant** — Explain, change, review, debug and plan.
- **Diff Approval** — Compare AI changes before applying them.
- **Project-Aware AI** — Uses other project files as reference, within a size limit.
- **Secure Authentication** — Accounts with protected API routes.

---

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- Monaco Editor
- CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcrypt
- Helmet
- Express Rate Limit
- Zod Validation

### AI Integration
- OpenAI-compatible API
- Groq and Ollama support
- Configurable AI model

### Deployment & Tools
- Git & GitHub
- Render
- MongoDB Atlas
- VS Code

---

## 📁 Project Structure

```text
codedock/
│
├── client/
│   ├── src/
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── index.js
│   │   ├── app.js
│   │   ├── models.js
│   │   ├── ai.js
│   │   └── app.test.js
│   └── package.json
│
├── .env.example
├── render.yaml
└── README.md
```

---

## ⚙️ Installation & Setup

### 1. Clone Repository

```bash
git clone https://github.com/ankitkumar-dev07/codedock.git
cd codedock
```

### 2. Install Dependencies

```bash
npm install
```

Requires **Node.js 22+**.

### 3. Configure Environment

Create a `.env` file in the root folder.

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
PORT=4000

AI_BASE_URL=https://api.groq.com/openai/v1
AI_MODEL=openai/gpt-oss-120b
AI_API_KEY=your_api_key
```

### 4. Start Development Servers

```bash
npm run dev:server
```

In a second terminal:

```bash
npm run dev:client
```

Open http://localhost:5173.

Never upload `.env` files, database credentials or API keys to GitHub.

---

## 🌐 Deployment

CodeDock runs as a **single Render Web Service** that serves both the API and the frontend, with **MongoDB Atlas** as the database.

- **Build Command:** `npm ci --include=dev && npm run build`
- **Start Command:** `npm start`

Set `NODE_ENV=production` and the other environment variables in Render.

---

## 🎨 Design Philosophy

- Clean, editor-style light interface.
- Monospace file names for a developer feel.
- One accent colour for clear actions.
- Simple in-app dialogs.

---

## 🔐 Security

- Password hashing with bcrypt.
- JWT stored in HTTP-only cookies.
- Protected API routes and per-user projects.
- Request validation and rate limiting.
- Security headers.
- Sandboxed code preview.

---

## 🚀 Project Goals

To make writing, previewing and understanding code simple for learners and developers by combining full-stack development with AI assistance.

---

## 👨‍💻 Developer

**Ankit Kumar**

MERN Stack Developer

- GitHub: https://github.com/ankitkumar-dev07
- LinkedIn: https://www.linkedin.com/in/ankitkumar-da/

---

## 📄 License

This project is available for educational and portfolio purposes.

---

<p align="center">
  <b>CodeDock — Write. Preview. Improve.</b>
</p>
