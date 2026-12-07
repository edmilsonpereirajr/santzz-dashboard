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

/* ---------- Busca por cidade ou CEP ---------- */
const STATES = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará",
  DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso",
  MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná",
  PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo",
  SE: "Sergipe", TO: "Tocantins",
};

// Tira acentos e caixa: "São Paulo" e "sao paulo" viram o mesmo texto.
const normalize = (s) =>
  String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// O Open-Meteo pode devolver o estado como "São Paulo", "Estado de São Paulo" ou, no caso do DF, "Federal District".
function sameState(admin1, uf) {
  const a = normalize(admin1);
  const name = normalize(STATES[uf]);
  if (!a || !name) return false;
  return a === name || a === normalize(uf) || a === `estado de ${name}` || a === `state of ${name}` ||
    (uf === "DF" && a === "federal district");
}

// Só números, espaços e hífen: a pessoa quis digitar um CEP, não uma cidade.
const looksLikeCep = (value) => /^[\d\s-]+$/.test(value);

function parseQuery(raw) {
  const value = raw.trim();
  if (looksLikeCep(value)) {
    const digits = value.replace(/\D/g, "");
    if (digits.length !== 8) throw new Error("Digite o CEP com 8 números (ex: 01001-000).");
    return { type: "cep", cep: digits };
  }
  return { type: "city", city: value };
}

async function lookupCep(cep) {
  let res;
  try {
    res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
  } catch {
    throw new Error("Não foi possível consultar o CEP. Verifique sua conexão.");
  }
  if (res.status === 400) throw new Error("CEP inválido. Digite 8 números (ex: 01001-000).");
  if (!res.ok) throw new Error("O serviço de CEP está indisponível. Tente novamente em instantes.");
  const data = await res.json().catch(() => null);
  // CEP inexistente: o ViaCEP responde 200 com { "erro": "true" }.
  if (!data || data.erro || !data.localidade) throw new Error("CEP não encontrado.");
  return data;
}

async function placeFromCity(city) {
  const geo = await getJSON(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt`
  );
  if (!geo.results || !geo.results.length) throw new Error("Cidade não encontrada.");
  const { latitude, longitude, name, admin1, country } = geo.results[0];
  return {
    latitude,
    longitude,
    title: [name, admin1, country].filter(Boolean).join(", "),
    address: "",
    note: false,
  };
}

async function placeFromCep(cep) {
  const addr = await lookupCep(cep);
  // Cidades com o mesmo nome existem em vários estados: busca no Brasil e escolhe pelo estado do CEP.
  const geo = await getJSON(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(addr.localidade)}` +
      `&count=10&language=pt&countryCode=BR`
  );
  const results = (geo.results || []).filter((r) => !r.country_code || r.country_code === "BR");
  const sameName = (r) => normalize(r.name) === normalize(addr.localidade);
  const match =
    results.find((r) => sameState(r.admin1, addr.uf) && sameName(r)) ||
    results.find((r) => sameState(r.admin1, addr.uf)) ||
    results.find((r) => !r.admin1 && sameName(r));
  if (!match) throw new Error("Encontrei o CEP, mas não consegui localizar a cidade dele no mapa.");

  const stateName = addr.estado || STATES[addr.uf] || addr.uf;
  const street = [addr.logradouro, addr.bairro].filter(Boolean).join(", ");
  return {
    latitude: match.latitude,
    longitude: match.longitude,
    title: [addr.localidade, stateName].filter(Boolean).join(", "),
    address: street ? `${street} (CEP ${addr.cep})` : `CEP ${addr.cep}`,
    note: true,
  };
}

const resolvePlace = (query) => (query.type === "cep" ? placeFromCep(query.cep) : placeFromCity(query.city));

let searchId = 0; // ignora respostas de buscas antigas se a pessoa buscar de novo rápido

async function loadWeather(input) {
  const id = ++searchId;
  const status = $("weatherStatus");
  status.className = "status";
  status.textContent = "Buscando...";
  $("weather").hidden = true;
  try {
    const place = await resolvePlace(parseQuery(input));
    const data = await getJSON(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
        `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`
    );
    if (id !== searchId) return;

    const c = data.current;
    const [emoji, desc] = wc(c.weather_code);
    $("wEmoji").textContent = emoji;
    $("wPlace").textContent = place.title;
    $("wAddress").textContent = place.address;
    $("wAddress").hidden = !place.address;
    $("wNote").hidden = !place.note;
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
    localStorage.setItem("city", input);
  } catch (err) {
    if (id !== searchId) return;
    status.className = "status error";
    status.textContent = err.message || "Não foi possível carregar o clima.";
  }
}

$("cityForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const query = $("cityInput").value.trim();
  if (query) loadWeather(query);
});

// Coloca o hífen sozinho enquanto a pessoa digita um CEP: 01001000 vira 01001-000.
$("cityInput").addEventListener("input", (e) => {
  const v = e.target.value;
  if (/^\d{6,8}$/.test(v)) e.target.value = `${v.slice(0, 5)}-${v.slice(5)}`;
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
