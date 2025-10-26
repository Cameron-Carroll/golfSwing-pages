## Project Overview

- **Frontend:**  
  A dynamic web interface built with HTML, CSS, and D3.js.  
  Users adjust sliders for swing parameters such as:
  - Face Angle  
  - Smash Factor  
  - Attack Angle  
  - Club Speed  
  - Club Path  

  The app instantly updates:
  - A **radar chart** showing swing characteristics  
  - A **ball trajectory plot** visualizing flight path  
  - A **performance summary box** displaying predicted carry, total distance, height, and ball speed  

- **Backend (Model API):**  
  A lightweight Flask server trained on real golf-tracking data (`golf_data.csv`).  
  The model uses a mutlivariate regression pipeline with `StandardScaler` to predict five outputs:
  - Total Distance  
  - Carry Flat Length  
  - Max Height (Height)  
  - Max Height (Distance)  
  - Ball Speed  

  It receives JSON input from the frontend and returns predicted values as JSON.

---

## System Architecture


- The browser sends `POST` requests to https://camerondatavs.pythonanywhere.com/predict-lr

- The Flask backend processes the input and responds with predictions.  
- The D3.js frontend updates visualizations based on those predictions.

---

##  Tech Stack

**Frontend:**  
- HTML / CSS  
- JavaScript (ES6)  
- D3.js (for visualization)

**Backend:**  
- Python 3.13  
- Flask  
- Pandas  
- Scikit-Learn (LinearRegression + StandardScaler)

---

##  Deployment

- **Frontend:** Hosted via **GitHub Pages** at  
`https://<your-username>.github.io/golf-swing-visualization/`     CHANGE THIS --################################################################################
- **Backend:** Hosted via **PythonAnywhere** at  
`https://camerondatavs.pythonanywhere.com/predict-lr`

---

## 🏌️ Usage

1. Open the GitHub Pages site in a browser.  
2. Adjust the sliders to simulate different swing conditions.  
3. Watch the ball-flight curve, radar chart, and performance summary update instantly.  

---# golfSwing-pages
# golfSwing-pages
# golfSwing-pages
