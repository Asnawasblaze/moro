# Moro AI - Quick Start Guide

## Prerequisites

Before starting, ensure you have the following installed:

- **Python 3.8+** (Download: https://www.python.org/downloads/)
- **Node.js 18+** (Download: https://nodejs.org/)
- **Webcam** connected to your computer

---

## Step-by-Step Commands to Start the Project

### Step 1: Open Terminal/Command Prompt

Open your terminal or command prompt and navigate to the project folder:

```bash
cd "d:\Infipost\moro project\m\m\moro\moroai\moro_integrated"
```

---

### Step 2: Setup Backend (Python Server)

#### 2.1 Navigate to the backend folder:
```bash
cd backend
```

#### 2.2 Create a virtual environment (recommended):
```bash
python -m venv venv
```

#### 2.3 Activate the virtual environment:

**On Windows:**
```bash
venv\Scripts\activate
```

**On Mac/Linux:**
```bash
source venv/bin/activate
```

#### 2.4 Install Python dependencies:
```bash
pip install -r requirements.txt
```

#### 2.5 Start the backend server:
```bash
python app.py
```

You should see:
```
==================================================
  MORO AI - Integrated Surveillance System
==================================================

📡 Starting server on http://localhost:5001
📹 Camera will start when you click 'Start Camera' in the dashboard

Press Ctrl+C to stop
```

**Keep this terminal open!**

---

### Step 3: Setup Frontend (React Web App)

#### 3.1 Open a NEW terminal window

#### 3.2 Navigate to the frontend folder:
```bash
cd "d:\Infipost\moro project\m\m\moro\moroai\moro_integrated\frontend"
```

#### 3.3 Install Node.js dependencies:
```bash
npm install
```

#### 3.4 Start the development server:
```bash
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

---

### Step 4: Open the Application

Open your browser and go to:

```
http://localhost:3000
```

---

## Quick Commands Summary

| Step | Command | Description |
|------|---------|-------------|
| 1 | `cd backend` | Go to backend folder |
| 2 | `python -m venv venv` | Create virtual environment |
| 3 | `venv\Scripts\activate` | Activate virtual environment |
| 4 | `pip install -r requirements.txt` | Install Python packages |
| 5 | `python app.py` | Start backend server |
| 6 | *(New terminal)* `cd frontend` | Go to frontend folder |
| 7 | `npm install` | Install Node packages |
| 8 | `npm run dev` | Start frontend dev server |
| 9 | Open `http://localhost:3000` | Access the app |

---

## Using the Application

1. **Click "Start Camera"** button in the dashboard
2. **Toggle AI Models** on/off using the model buttons
3. **Enroll Faces** via sidebar → Face Enrollment
4. **Enroll Pets** via sidebar → Pet Enrollment
5. **View History** via sidebar → History & Logs

---

## Stopping the Application

1. In the **frontend terminal**: Press `Ctrl + C`
2. In the **backend terminal**: Press `Ctrl + C`

---

## Troubleshooting

### Camera not working?
- Ensure your webcam is connected
- Check if another application is using the camera
- Try restarting the backend server

### Backend errors?
- Make sure virtual environment is activated
- Reinstall dependencies: `pip install -r requirements.txt`

### Frontend errors?
- Delete `node_modules` folder and run `npm install` again

### CORS errors in browser?
- Make sure the backend is running on port 5001
- Restart both frontend and backend

---

## Production Build

To build the frontend for production:

```bash
cd frontend
npm run build
```

The built files will be in `frontend/dist/`. The Flask backend automatically serves these files.

For production, you only need to run:
```bash
cd backend
python app.py
```

Then access at `http://localhost:5001`