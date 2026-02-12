// ===============================
// Helpers / State
// ===============================
const $ = (id) => document.getElementById(id);

let lastGeo = null;
let suggestions = [];
let debounceTimer = null;

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function getApiKey() {
  return typeof OPENWEATHER_API_KEY !== "undefined" ? OPENWEATHER_API_KEY : "";
}

function getUnits() {
  return $("unitToggle").checked ? "imperial" : "metric";
}

function formatCountry(countryCode) {
  // "DE" -> "Germany"
  try {
    return regionNames.of(countryCode) || countryCode;
  } catch {
    return countryCode;
  }
}

function formatCityLabel(geo) {
  const countryName = formatCountry(geo.country);
  const statePart = geo.state ? `, ${geo.state}` : "";
  return `${geo.name}${statePart}, ${countryName}`;
}

function isNightFromIcon(icon) {
  // OpenWeather icons end with 'n' for night
  return typeof icon === "string" && icon.endsWith("n");
}

function bgClassFromWeather(current) {
  // current.weather[0].id is a weather condition code
  const id = current?.weather?.[0]?.id;
  const icon = current?.weather?.[0]?.icon;

  // If night icon, prefer night tint
  if (isNightFromIcon(icon)) return "bg-night";

  // Groups by OpenWeather codes
  // 2xx Thunderstorm, 3xx Drizzle, 5xx Rain, 6xx Snow, 7xx Atmosphere, 800 Clear, 80x Clouds
  if (id >= 200 && id < 600) return "bg-rain";
  if (id >= 600 && id < 700) return "bg-snow";
  if (id === 800) return "bg-sun";
  if (id > 800 && id < 900) return "bg-clouds";

  // default
  return "bg-clouds";
}

function applyDynamicBackground(currentWeather) {
  const classes = ["bg-default", "bg-sun", "bg-clouds", "bg-rain", "bg-snow", "bg-night"];
  document.body.classList.remove(...classes);
  document.body.classList.add(bgClassFromWeather(currentWeather));
}


// ===============================
// UI
// ===============================

function setStatus(type, message) {
  const el = $("status");
  el.className = "";

  if (!message) {
    el.style.display = "none";
    el.textContent = "";
    return;
  }

  el.style.display = "block";

  if (type === "loading") {
    el.classList.add("status--loading");
    // Small spinner + optional text
    el.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${message}</span>`;
    return;
  }

  el.textContent = message;
  if (type === "error") el.classList.add("status--error");
}


function showHint(show) {
  $("weatherHint").style.display = show ? "block" : "none";
}

function updateClearButton() {
  $("clear").style.display = $("search").value.trim().length ? "block" : "none";
}

function closeSuggestions() {
  const box = $("suggestions");
  box.innerHTML = "";
  box.style.display = "none";
  suggestions = [];
}

function hideResults() {
  $("weather-data").style.display = "none";
  $("weather-data").innerHTML = "";

  $("forecast").style.display = "none";
  $("forecast").innerHTML = "";
}

function hardReset() {
  $("search").value = "";
  updateClearButton();

  closeSuggestions();
  hideResults();
  showHint(false);
  setStatus("", "");

  lastGeo = null;

  localStorage.removeItem("weather:lastCityText");
  localStorage.removeItem("weather:units");
  localStorage.removeItem("weather:lastGeo");

  // optional: reset units to °C
  $("unitToggle").checked = false;
  document.body.classList.remove("bg-sun", "bg-clouds", "bg-rain", "bg-snow", "bg-night");
  document.body.classList.add("bg-default");
  document.body.classList.add("is-centered");
  document.body.classList.remove("has-results");

}

// ===============================
// Storage
// ===============================
function saveState(cityText, units, geo) {
  localStorage.setItem("weather:lastCityText", cityText);
  localStorage.setItem("weather:units", units);
  localStorage.setItem("weather:lastGeo", JSON.stringify(geo));
}

function loadState() {
  return {
    cityText: localStorage.getItem("weather:lastCityText"),
    units: localStorage.getItem("weather:units"),
    geo: JSON.parse(localStorage.getItem("weather:lastGeo") || "null"),
  };
}

// ===============================
// API
// ===============================
async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fetchGeocode(query) {
  const key = getApiKey();
  const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
    query
  )}&limit=6&appid=${key}`;
  const data = await fetchJSON(url);
  return Array.isArray(data) ? data : [];
}

async function fetchWeatherData(lat, lon, units) {
  const key = getApiKey();

  const currentURL = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=${units}&appid=${key}`;
  const forecastURL = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=${units}&appid=${key}`;

  return Promise.all([fetchJSON(currentURL), fetchJSON(forecastURL)]);
}

// ===============================
// Rendering
// ===============================
function formatTemp(value, units) {
  return `${Math.round(value)}${units === "imperial" ? "°F" : "°C"}`;
}

function renderCurrent(data, units) {
  const el = $("weather-data");
  el.style.display = "flex";

  el.classList.remove("fade-in");
  void el.offsetWidth; // restart animation
  el.classList.add("fade-in");

  el.innerHTML = `
    <img src="https://openweathermap.org/img/wn/${data.weather[0].icon}.png" width="100" />
    <div>
      <h2>${data.name}</h2>
      <p><strong>Temperature:</strong> ${formatTemp(data.main.temp, units)}</p>
      <p><strong>Description:</strong> ${data.weather[0].description}</p>
      <p class="small">
        <strong>Humidity:</strong> ${data.main.humidity}% ·
        <strong>Wind:</strong> ${Math.round(data.wind.speed)} ${units === "imperial" ? "mph" : "m/s"}
      </p>
    </div>
  `;
}

function renderForecast(data, units) {
  const el = $("forecast");
  el.style.display = "block";

  el.classList.remove("fade-in");
  void el.offsetWidth;
  el.classList.add("fade-in");


  const days = data.list.filter((item) => item.dt_txt.includes("12:00:00")).slice(0, 5);

  el.innerHTML = `
    <h3>5-Day Forecast</h3>
    <div class="forecast-grid">
      ${days
        .map((d) => {
          const day = new Date(d.dt * 1000).toLocaleDateString(undefined, { weekday: "short" });
          return `
            <div class="forecast-card">
              <div class="day">${day}</div>
              <img src="https://openweathermap.org/img/wn/${d.weather[0].icon}.png" width="60" />
              <div>${formatTemp(d.main.temp, units)}</div>
              <div class="small">${d.weather[0].description}</div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderSuggestions(list) {
  const box = $("suggestions");

  if (!list.length) {
    closeSuggestions();
    return;
  }

  suggestions = list;
  box.style.display = "block";
  box.innerHTML = list
    .map((r, i) => {
      const title = `${r.name}${r.state ? ", " + r.state : ""}, ${formatCountry(r.country)}`;
      const sub = `lat ${r.lat.toFixed(2)}, lon ${r.lon.toFixed(2)}`;
      return `
        <div class="suggestion-item" data-index="${i}">
          <div class="suggestion-title">${title}</div>
          <div class="suggestion-sub">${sub}</div>
        </div>
      `;
    })
    .join("");

  box.querySelectorAll(".suggestion-item").forEach((el) => {
    el.addEventListener("click", () => {
      const geo = suggestions[Number(el.dataset.index)];
      // Put the correct formatted name into the input:
      $("search").value = formatCityLabel(geo);
      updateClearButton();
      closeSuggestions();
      loadWeather(geo);
    });
  });
}

// ===============================
// Core logic
// ===============================
async function loadWeather(geo) {
  const key = getApiKey();
  if (!key) {
    setStatus("error", "Missing API key. Add it to config.js.");
    return;
  }

  const units = getUnits();

  setStatus("loading", "Loading...");
  closeSuggestions();

  try {
    const [current, forecast] = await fetchWeatherData(geo.lat, geo.lon, units);
    applyDynamicBackground(current);
    renderCurrent(current, units);
    renderForecast(forecast, units);
    document.body.classList.remove("is-centered");
    document.body.classList.add("has-results");

    // Show hint only when results are visible
    showHint(true);

    // Save for units toggle
    lastGeo = geo;

    // Save state for refresh
    const label = formatCityLabel(geo);
    saveState(label, units, geo);

    // Make sure the input shows the correct official label (not what user typed)
    $("search").value = label;
    updateClearButton();

    setStatus("", "");
  } catch (err) {
    console.log(err);
    setStatus("error", "Something went wrong.");
    showHint(false);
    hideResults();
  }
}

async function searchCity() {
  const query = $("search").value.trim();
  if (!query) return;

  setStatus("loading", "Searching...");
  showHint(false);
  hideResults();

  try {
    const results = await fetchGeocode(query);
    if (!results.length) {
      setStatus("error", "City not found.");
      return;
    }

    // If user presses Search without picking a suggestion,
    // take the first result and normalize the input text:
    const geo = results[0];
    $("search").value = formatCityLabel(geo);
    updateClearButton();
    await loadWeather(geo);
  } catch (err) {
    console.log(err);
    setStatus("error", "Something went wrong.");
  }
}

// ===============================
// Init / Events
// ===============================
function init() {
  const state = loadState();


  document.body.classList.add("bg-default");

  // Restore units
  if (state.units === "imperial") $("unitToggle").checked = true;

  // Restore last selected location (no geocoding on refresh)
  if (state.geo) {
    lastGeo = state.geo;
    $("search").value = state.cityText || formatCityLabel(state.geo);
    updateClearButton();
    loadWeather(state.geo);
  } else {
    updateClearButton();
    showHint(false);
    setStatus("", "");
    hideResults();
  }

  $("submit").addEventListener("click", searchCity);

  $("search").addEventListener("input", () => {
    updateClearButton();

    const key = getApiKey();
    const q = $("search").value.trim();

    if (!key || q.length < 2) {
      closeSuggestions();
      return;
    }

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      try {
        const results = await fetchGeocode(q);
        renderSuggestions(results);
      } catch {
        closeSuggestions();
      }
    }, 300);
  });

  $("search").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      // If suggestions are visible, just run normal search (simple UX)
      e.preventDefault();
      searchCity();
    }
    if (e.key === "Escape") {
      closeSuggestions();
    }
  });
  
  document.body.classList.add("is-centered");
  document.body.classList.remove("has-results");

  // Clear button: full reset
  $("clear").addEventListener("click", hardReset);

  // Units toggle: update using cached lastGeo (no geocoding)
  $("unitToggle").addEventListener("change", () => {
    if (lastGeo) loadWeather(lastGeo);
  });

  // Close suggestions on outside click
  document.addEventListener("click", (e) => {
    const wrap = document.querySelector(".search-wrap");
    if (wrap && !wrap.contains(e.target)) closeSuggestions();
  });
}

init();
