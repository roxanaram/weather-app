# Weather App

![Language](https://img.shields.io/badge/Language-HTML%20%7C%20CSS%20%7C%20JavaScript-blue)
![API](https://img.shields.io/badge/API-OpenWeather-FF7A00)
![Async](https://img.shields.io/badge/Concept-Async%20%2F%20Await-purple)
![UI](https://img.shields.io/badge/UI-Autocomplete%20%2B%20Animations-8A2BE2)
![License](https://img.shields.io/badge/License-MIT-green)
![Status](https://img.shields.io/badge/Status-Active-brightgreen)

A modern front-end weather application built with vanilla HTML, CSS, and JavaScript.  
It features city autocomplete, real-time weather data, a 5-day forecast, smooth UI animations, and dynamic backgrounds that adapt to current weather conditions.

---

## How It Works

When you type a city name, the application:

1. Uses **OpenWeather Geocoding API** to fetch matching city suggestions.
2. Converts the selected city into geographic coordinates (latitude & longitude).
3. Fetches:
   - Current weather conditions
   - 5-day forecast
4. Dynamically updates the UI with:
   - Fade-in weather cards
   - A loading spinner
   - Background image/tint based on weather type (sun, rain, snow, night)
5. Allows live switching between **°C and °F** without repeating geocoding (coordinates are cached).

---

## Technical Architecture

### Core Technologies
- **HTML5** – Application structure
- **CSS3** – Flexbox layout, dropdown UI, animations, layered backgrounds
- **JavaScript (ES6+)** – Async/await, Fetch API, DOM manipulation
- **OpenWeather API** – Geocoding + Weather + Forecast

### Front-End Architecture
- Modular function structure (separated UI, API, rendering, and state logic)
- Cached `lastGeo` object prevents redundant API calls
- LocalStorage persists:
  - Last selected city
  - Units preference
- Conditional class toggling controls:
  - Layout animation
  - Background switching
  - Loading states

---

## Features

- City autocomplete with state + country name
- Current weather conditions
- 5-day forecast cards
- °C / °F toggle (no extra geocoding request)
- Smooth fade-in animations
- Loading spinner instead of blocking text
- Dynamic background (sun / clouds / rain / snow / night)
- Reset button inside search input
- Automatic state persistence via localStorage

---

## Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/roxanaram/weather-app.git
cd weather-app
```

### 2. Configure API Key

Create a file called `config.js` in the project root:

```js
const OPENWEATHER_API_KEY = "YOUR_API_KEY_HERE";
```

A template file `config.example.js` is included.

> Note: `config.js` is gitignored to prevent API key leaks.

### 3. Run the app

Simply open:

```
index.html
```

Or use VS Code Live Server for development.

---

## Project Structure

```
weather-app/
├── index.html           # UI layout and structure
├── styles.css           # Layout, animations, background logic
├── script.js            # Fetch logic, state management, rendering
├── config.example.js    # API key template
├── config.js            # Local API key (not committed)
├── .gitignore
└── README.md
```

---

## Example Usage

**Input:**  
`berlin`

**User selects:**  
`Berlin, Germany`

**Output:**  
- Current temperature and weather description  
- 5-day forecast  
- Background changes based on weather type  
- Units toggle updates values instantly  

---

## Limitations

- API key is exposed client-side (acceptable for learning projects, not production-ready)
- Forecast selection uses midday snapshots (simplified logic)
- No server-side rendering
- No offline support

---

## Future Improvements

- Add keyboard navigation (↑ ↓ Enter) for autocomplete
- Add hourly forecast
- Add geolocation (“Use my location”)
- Add backend proxy to secure API key
- Improve mobile-first layout refinements
- Add theme toggle (dark/light UI mode)

---

## License

MIT License — free to use, modify, and distribute.
