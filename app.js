// ===== CONFIG =====
const CONFIG = {
  OPENWEATHER_KEY: "YOUR_OPENWEATHER_KEY",
  AGMARKNET_KEY: "YOUR_AGMARKNET_KEY",
  HUGGINGFACE_TOKEN: "YOUR_HUGGINGFACE_TOKEN",
  HF_MODEL: "nateraw/plant-disease-classification",
};

// ===== PRELOADED DATA =====
const PRELOADED_PRICES = [
  { state: "Punjab", crop: "Wheat", price: 27 },
  { state: "Maharashtra", crop: "Cotton", price: 52 },
  { state: "Kerala", crop: "Rubber", price: 100 },
  { state: "Gujarat", crop: "Groundnut", price: 40 },
  { state: "Tamil Nadu", crop: "Sugarcane", price: 3.2 },
  { state: "Uttar Pradesh", crop: "Rice", price: 28 },
];
const OFFLINE_WEATHER = {
  delhi: { temp: 30, desc: "Clear skies", humidity: 45 },
  mumbai: { temp: 32, desc: "Humid", humidity: 80 },
  chennai: { temp: 34, desc: "Hot", humidity: 70 },
};

// ===== HELPER =====
function speak(text) {
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-IN";
  speechSynthesis.speak(utter);
}

// ===== CROP ADVICE =====
document.getElementById("cropForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const soil = document.getElementById("soilType").value.toLowerCase();
  let crops = "Wheat, Rice";
  if (soil.includes("sandy")) crops = "Groundnut, Cotton";
  else if (soil.includes("clay")) crops = "Paddy, Sugarcane";
  else if (soil.includes("loam")) crops = "Wheat, Maize, Pulses";
  document.getElementById("cropResult").innerHTML = `<b>Recommended Crops:</b> ${crops}`;
  speak(`Recommended crops are ${crops}`);
});

// ===== SOIL ADVICE =====
document.getElementById("soilForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const ph = parseFloat(document.getElementById("phLevel").value);
  let msg = "Soil is balanced.";
  if (ph < 6) msg = "Soil is acidic. Add lime.";
  else if (ph > 8) msg = "Soil is alkaline. Add compost.";
  document.getElementById("soilResult").textContent = msg;
  speak(msg);
});

// ===== WEATHER =====
document.getElementById("getWeatherBtn").addEventListener("click", getWeather);
async function getWeather() {
  const city = document.getElementById("cityInput").value.trim().toLowerCase();
  const key = CONFIG.OPENWEATHER_KEY;
  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${key}&units=metric`
    );
    const data = await res.json();
    document.getElementById(
      "weatherData"
    ).innerHTML = `${city}: ${data.main.temp}°C, ${data.weather[0].description}`;
    speak(`Weather in ${city} is ${data.main.temp} degrees`);
  } catch {
    if (OFFLINE_WEATHER[city]) {
      const w = OFFLINE_WEATHER[city];
      document.getElementById(
        "weatherData"
      ).innerHTML = `${city}: ${w.temp}°C, ${w.desc} (offline)`;
      speak(`Offline weather for ${city}`);
    } else {
      document.getElementById("weatherData").textContent = "No data available.";
      speak("No data available");
    }
  }
}

// ===== MARKET PRICES =====
const stateSelect = document.getElementById("stateSelect");
PRELOADED_PRICES.forEach((p) => {
  const opt = document.createElement("option");
  opt.value = p.state;
  opt.textContent = p.state;
  stateSelect.appendChild(opt);
});
document.getElementById("fetchPrices").addEventListener("click", () => {
  const state = stateSelect.value;
  const list = PRELOADED_PRICES.filter((p) => p.state === state || !state);
  const tbody = document.querySelector("#priceTable tbody");
  tbody.innerHTML = "";
  list.forEach((r) => {
    tbody.innerHTML += `<tr><td>${r.crop}</td><td>${r.price}</td><td>${r.state}</td></tr>`;
  });
  speak(`Showing prices for ${state || "all states"}`);
});

// ===== PEST DETECTION =====
document.getElementById("analyzeBtn").addEventListener("click", analyzePest);
async function analyzePest() {
  const img = document.getElementById("pestImage").files[0];
  if (!img) {
    speak("Upload an image first.");
    return;
  }
  const res = await fetch(
    `https://api-inference.huggingface.co/models/${CONFIG.HF_MODEL}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${CONFIG.HUGGINGFACE_TOKEN}` },
      body: img,
    }
  );
  const result = await res.json();
  const label = result[0]?.label || "Unknown";
  const conf = (result[0]?.score * 100).toFixed(2);
  document.getElementById(
    "pestResult"
  ).innerHTML = `🌿 ${label} (${conf}% confidence)`;
  speak(`Detected ${label}`);
}

// ===== VOICE =====
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;
const sr = new SpeechRecognition();
sr.lang = "en-IN";
document.getElementById("voiceBtn").addEventListener("click", () => {
  sr.start();
  speak("Listening...");
});
sr.onresult = (e) => {
  const cmd = e.results[0][0].transcript.toLowerCase();
  if (cmd.includes("weather")) getWeather();
  else if (cmd.includes("price")) document.getElementById("fetchPrices").click();
  else speak("Command not recognized.");
};
