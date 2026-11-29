const $ = (id) => document.getElementById(id);

/* ---------- Tema ---------- */
const savedTheme = localStorage.getItem("theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
$("themeBtn").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
});

/* ---------- Clima (Open-Meteo) ---------- */
const WEATHER_CODES = {
  0: ["☀️", "Céu limpo"], 1: ["🌤️", "Quase limpo"], 2: ["⛅", "Parcialmente nublado"], 3: ["☁️", "Nublado"],
  45: ["🌫️", "Neblina"], 48: ["🌫️", "Neblina com geada"],
  51: ["🌦️", "Garoa fraca"], 53: ["🌦️", "Garoa"], 55: ["🌧️", "Garoa forte"],
  61: ["🌧️", "Chuva fraca"], 63: ["🌧️", "Chuva"], 65: ["🌧️", "Chuva forte"],
  71: ["🌨️", "Neve fraca"], 73: ["🌨️", "Neve"], 75: ["❄️", "Neve forte"],
  80: ["🌦️", "Pancadas de chuva"], 81: ["🌧️", "Pancadas fortes"], 82: ["⛈️", "Pancadas violentas"],
  95: ["⛈️", "Tempestade"], 96: ["⛈️", "Tempestade com granizo"], 99: ["⛈️", "Tempestade forte com granizo"],
};
const wc = (code) => WEATHER_CODES[code] || ["🌡️", "Indefinido"];

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Erro ${res.status}`);
  return res.json();
}

async function loadWeather(city) {
  const status = $("weatherStatus");
  status.className = "status";
  status.textContent = "Buscando...";
  $("weather").hidden = true;
  try {
    const geo = await getJSON(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt`
    );
    if (!geo.results || !geo.results.length) throw new Error("Cidade não encontrada.");
    const { latitude, longitude, name, admin1, country } = geo.results[0];

    const data = await getJSON(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`
    );

    const c = data.current;
    const [emoji, desc] = wc(c.weather_code);
    $("wEmoji").textContent = emoji;
    $("wPlace").textContent = [name, admin1, country].filter(Boolean).join(", ");
    $("wTemp").textContent = `${Math.round(c.temperature_2m)}°C`;
    $("wDesc").textContent = desc;
    $("wFeels").textContent = `${Math.round(c.apparent_temperature)}°C`;
    $("wHum").textContent = `${c.relative_humidity_2m}%`;
    $("wWind").textContent = `${Math.round(c.wind_speed_10m)} km/h`;

    $("forecast").innerHTML = data.daily.time
      .map((d, i) => {
        const day = new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short" });
        return `<div class="day">
          <div class="d">${day}</div>
          <div class="e">${wc(data.daily.weather_code[i])[0]}</div>
          <div class="t">${Math.round(data.daily.temperature_2m_max[i])}° / ${Math.round(data.daily.temperature_2m_min[i])}°</div>
        </div>`;
      })
      .join("");

    status.textContent = "";
    $("weather").hidden = false;
    localStorage.setItem("city", city);
  } catch (err) {
    status.className = "status error";
    status.textContent = err.message || "Não foi possível carregar o clima.";
  }
}

$("cityForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const city = $("cityInput").value.trim();
  if (city) loadWeather(city);
});

/* ---------- Cotações (AwesomeAPI) ---------- */
const PAIRS = [
  { key: "USDBRL", label: "Dólar (USD)" },
  { key: "EURBRL", label: "Euro (EUR)" },
  { key: "BTCBRL", label: "Bitcoin (BTC)" },
];
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

async function loadFx() {
  const status = $("fxStatus");
  status.className = "status";
  status.textContent = "";
  if (!$("fx").children.length) {
    $("fx").innerHTML = PAIRS.map(() => '<div class="skeleton"></div>').join("");
  }
  try {
    const data = await getJSON("https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,BTC-BRL");
    $("fx").innerHTML = PAIRS.map(({ key, label }) => {
      const q = data[key];
      const pct = parseFloat(q.pctChange);
      const cls = pct >= 0 ? "up" : "down";
      const arrow = pct >= 0 ? "▲" : "▼";
      return `<div class="coin">
        <div class="n">${label}</div>
        <div class="v">${brl.format(parseFloat(q.bid))}</div>
        <div class="p ${cls}">${arrow} ${Math.abs(pct).toFixed(2)}% hoje</div>
      </div>`;
    }).join("");
    $("fxUpdated").textContent = `Atualizado às ${new Date().toLocaleTimeString("pt-BR")}`;
  } catch (err) {
    $("fx").innerHTML = "";
    status.className = "status error";
    status.textContent = "Não foi possível carregar as cotações. Tente novamente.";
  }
}

$("fxRefresh").addEventListener("click", loadFx);

/* ---------- Início ---------- */
const lastCity = localStorage.getItem("city") || "Recife";
$("cityInput").value = lastCity;
loadWeather(lastCity);
loadFx();
setInterval(loadFx, 60000);
