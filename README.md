# CraveAI - AI-Food-Ordering-System
A full-stack, AI-powered online food ordering system featuring a **Content-Based Filtering + K-Nearest Neighbors (KNN)** restaurant recommendation engine and an interactive conversational **AI Voice Assistant**.

---

## 📂 Project Directory Structure

```
AI-Food-Ordering-System/
├── backend/                          # Backend API & Machine Learning Engine
│   ├── app.py                        # Flask REST API Server
│   ├── recommendation_engine.py      # Content-Based + KNN Recommender
│   ├── menu_generator.py             # Dynamic Menu Generator
│   ├── requirements.txt              # Backend Dependencies
│   └── data/                         # Active production datasets
│       ├── swiggy_category_encoded.csv
│       └── swiggy_master_cleaned.csv
├── frontend/                         # Modular Frontend Web Application
│   ├── index.html                    # Semantic UI Markup
│   ├── css/
│   │   └── style.css                 # Custom Styling & Animations
│   └── js/
│       ├── config.js                 # API Base URL Config
│       ├── api.js                    # REST API Client Methods
│       ├── cart.js                   # Cart Operations & Billing
│       ├── voice.js                  # Web Speech API Voice Agent (STT + TTS)
│       └── app.js                    # UI Events, Modals & Rendering
├── data/                             # Raw, intermediate & historical datasets
│   ├── swiggy_cleaned.csv
│   ├── swiggy_typed.csv
│   ├── swiggy_preprocessed.csv
│   ├── swiggy_location_cleaned.csv
│   ├── swiggy_location_reviewed.csv
│   ├── swiggy_offer_features.csv
│   ├── swiggy_master_cleaned.csv
│   ├── swiggy_category_encoded.csv
│   └── Zomato-data-.csv
├── notebooks/                        # Research, EDA & Model Evaluation Notebooks
│   ├── 01_data_understanding.ipynb   # Data cleaning, EDA & MultiLabelBinarizer setup
│   └── 02_recommendation_system.ipynb# ML model training, similarity testing & visuals
├── reports/                          # Generated plots & visualization charts
│   └── eda/
├── VIVA_PREPARATION.md               # Complete examiner Q&A & presentation guide
└── README.md                         # Project documentation
```

---

## 🏃 How to Run the Project

### 1. Install Backend Dependencies
```bash
python -m pip install -r backend/requirements.txt
```

### 2. Start the Backend Server
```bash
python backend/app.py
```

### 3. Open in Browser
Open your browser and navigate to:
```
http://127.0.0.1:5000
```
*(Or open `frontend/index.html` directly in your browser / via Live Server).*

---

## 🎓 Academic Viva & Presentation Notes
For complete answers to common examiner questions (e.g. *Why KNN? How does MultiLabelBinarizer work? What makes this different from Swiggy?*), refer to [VIVA_PREPARATION.md](file:///c:/Users/Manish%20Kumar/OneDrive/Documents/Desktop/pojext/VIVA_PREPARATION.md).
