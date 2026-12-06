# 🎵 LyricType – Lyrics Typing Practice Website

**Practice typing while enjoying your favourite music!**

LyricType is a YouTube-based lyrics typing practice web application that helps users improve their typing speed, accuracy, and consistency while following video captions in real time.

## 📌 About the Project

LyricType connects a YouTube video with its available captions and displays them in synchronization with video playback. Users can type the displayed lyrics and track their typing performance through real-time statistics.

The application supports English, Hindi, and Marathi captions when available for the selected video.

## ✨ Features

- **YouTube Integration:** Load videos using a YouTube URL.
- **Automatic Caption Fetching:** Retrieve available video captions using the backend.
- **Synchronized Lyrics:** Follow captions according to video playback.
- **Current Word Highlighting:** Highlight the active caption and approximate current word.
- **Multilingual Support:** English, Hindi, and Marathi language selection.
- **Typing Practice:** Type along with the displayed lyrics.
- **Performance Statistics:** Track WPM, accuracy, typing errors, and completion progress.
- **Achievements:** Unlock achievements based on typing performance.
- **Responsive Interface:** Designed for a comfortable user experience.

## 🛠️ Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Lucide React
- YouTube IFrame Player API

### Backend
- Python
- Flask
- Flask-CORS
- youtube-transcript-api

## 📂 Project Structure

```text
LyricType/
├── backend/
│   └── app.py
├── public/
├── src/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── screenshots/
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/LyricType.git
cd LyricType
```

### 2. Setup Frontend

```bash
npm install
npm run dev
```

### 3. Setup Backend

Open another terminal:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment on Windows:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the backend dependencies:

```bash
pip install flask flask-cors youtube-transcript-api
```

Start the Flask server:

```bash
python app.py
```

The backend runs at:

`http://127.0.0.1:5000`

The frontend normally runs at:

`http://localhost:5173`

Keep both terminals running while using the application.

## 🖼️ Screenshots

Screenshots of the LyricType application will be added here.

### Home / Dashboard
![LyricType Dashboard](screenshots/dashboard.png)

### YouTube Lyrics Synchronization
![Lyrics Synchronization](screenshots/lyrics-sync.png)

### Typing Practice and Statistics
![Typing Practice](screenshots/typing-practice.png)

### Achievements
![Achievements](screenshots/achievements.png)

## ⚠️ Important Note

LyricType retrieves captions that are available through YouTube's caption system. Videos without accessible captions may not work. Word-level highlighting is approximate because the retrieved captions do not necessarily provide individual word timestamps.

## 🚀 Future Improvements

- Permanent typing history and personal best records.
- Daily typing goals and progress tracking.
- Online deployment of frontend and backend.
- Improved mobile experience.

## 👨‍💻 Developer

**Devang Walke**

GitHub: [Devangwalke](https://github.com/Devangwalke)

---

*LyricType – Listen, Type, Improve!*
