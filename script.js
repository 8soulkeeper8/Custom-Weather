const API_KEY = 'c7e2447e79ae138450d0581a5033c877';
const CURRENT_API_URL = `https://api.openweathermap.org/data/2.5/weather?q=Moscow&appid=${API_KEY}&units=metric&lang=ru`;
const FORECAST_API_URL = `https://api.openweathermap.org/data/2.5/forecast?q=Moscow&appid=${API_KEY}&units=metric&lang=ru`;

const $ = (selector) => document.querySelector(selector);
const tempElement = $('.celsie');
const feelsLikeElement = $('.realcelsie');
const windElement = $('.wind-speed');
const windDirectionElement = $('.wind-direction');
const weatherStateElement = $('#weather-state');
const updatedAtElement = $('#updated-at');
const sceneCaptionElement = $('#scene-caption-text');
const animeElement = $('.anime-scene');
const weatherIconElement = $('.iconWeather');
const precipitationLabel = $('.precipitation-label');
const dailyForecastElement = $('#daily-forecast');
const hourlyForecastElement = $('#hourly-forecast');
const hourlyDateElement = $('#hourly-date');

const weatherLabels = { Clear: 'Ясное небо', Clouds: 'Облачно', Rain: 'Дождь', Drizzle: 'Морось', Snow: 'Снег', Thunderstorm: 'Гроза', Mist: 'Туман', Fog: 'Туман', Haze: 'Дымка' };
const weekdayFormatter = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' });
const dateFormatter = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
const fullDateFormatter = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });

function isRainy(icon, condition) {
    return ['Rain', 'Drizzle', 'Thunderstorm'].includes(condition) || icon.startsWith('09') || icon.startsWith('10');
}

function getAnimeImage(temperature, rainy) {
    if (rainy) {
        if (temperature > 10) return './img/rainy10.png';
        if (temperature > -7) return './img/rainy-7.png';
        return './img/rainy-15.png';
    }
    if (temperature > 30) return './img/30.png';
    if (temperature > 20) return './img/20.png';
    if (temperature > 10) return './img/10.png';
    if (temperature > 0) return './img/0.png';
    if (temperature > -7) return './img/-7.png';
    if (temperature > -15) return './img/-15.png';
    return './img/winter.png';
}

function getWindDirection(degrees) {
    const directions = ['северный', 'северо-восточный', 'восточный', 'юго-восточный', 'южный', 'юго-западный', 'западный', 'северо-западный'];
    return directions[Math.round(degrees / 45) % 8];
}

function signedTemperature(value) {
    const rounded = Math.round(value);
    return `${rounded > 0 ? '+' : ''}${rounded}°`;
}

function renderWeather(data) {
    const temperature = Math.round(data.main.temp);
    const condition = data.weather[0].main;
    const icon = data.weather[0].icon;
    const rainy = isRainy(icon, condition);
    const label = weatherLabels[condition] || data.weather[0].description;

    tempElement.textContent = signedTemperature(data.main.temp);
    feelsLikeElement.textContent = signedTemperature(data.main.feels_like);
    windElement.textContent = `${Math.round(data.wind.speed)} м/с`;
    windDirectionElement.textContent = `${getWindDirection(data.wind.deg || 0)} ветер`;
    weatherStateElement.textContent = label;
    updatedAtElement.textContent = `обновлено ${new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date())}`;
    sceneCaptionElement.textContent = rainy ? 'Зонт сегодня пригодится' : temperature < 5 ? 'Тёплый слой — хорошая идея' : 'Лёгкий день начинается здесь';
    precipitationLabel.textContent = rainy ? 'осадки возможны' : 'без осадков';
    animeElement.style.backgroundImage = `url('${getAnimeImage(temperature, rainy)}')`;
    weatherIconElement.style.backgroundImage = `url('https://openweathermap.org/img/wn/${icon}@2x.png')`;
    weatherIconElement.setAttribute('aria-label', label);
}

function renderDailyForecast(items) {
    const grouped = new Map();
    items.forEach((item) => {
        const key = item.dt_txt.slice(0, 10);
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(item);
    });

    dailyForecastElement.innerHTML = [...grouped.entries()].slice(0, 5).map(([date, entries], index) => {
        const representative = entries.reduce((closest, item) => Math.abs(new Date(item.dt_txt).getHours() - 13) < Math.abs(new Date(closest.dt_txt).getHours() - 13) ? item : closest, entries[0]);
        const temperatures = entries.map((item) => item.main.temp);
        const temp = Math.round(representative.main.temp);
        const rainy = isRainy(representative.weather[0].icon, representative.weather[0].main);
        const dayName = index === 0 ? 'Сегодня' : weekdayFormatter.format(new Date(`${date}T12:00:00`));
        return `<article class="day-card"><div class="day-card-label"><span>${dayName}</span><span>${dateFormatter.format(new Date(`${date}T12:00:00`))}</span></div><div class="day-character" style="background-image:url('${getAnimeImage(temp, rainy)}')" role="img" aria-label="Аниме-образ для ${dayName}"></div><span class="day-condition">${weatherLabels[representative.weather[0].main] || representative.weather[0].description}</span><div class="day-temps"><strong class="day-temp">${signedTemperature(Math.max(...temperatures))}</strong><span class="day-temp-low">${signedTemperature(Math.min(...temperatures))}</span></div></article>`;
    }).join('');
}

function renderHourlyForecast(items) {
    const today = new Date().toISOString().slice(0, 10);
    const todayItems = items.filter((item) => item.dt_txt.startsWith(today)).slice(0, 8);
    hourlyDateElement.textContent = todayItems[0] ? fullDateFormatter.format(new Date(todayItems[0].dt_txt)) : 'на сегодня';
    hourlyForecastElement.innerHTML = (todayItems.length ? todayItems : items.slice(0, 8)).map((item, index) => {
        const icon = item.weather[0].icon;
        return `<article class="hour-card"><span class="hour-time">${index === 0 ? 'Сейчас' : new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date(item.dt_txt))}</span><span class="hour-icon" style="background-image:url('https://openweathermap.org/img/wn/${icon}@2x.png')" aria-hidden="true"></span><strong class="hour-temp">${signedTemperature(item.main.temp)}</strong></article>`;
    }).join('');
}

function renderError() {
    weatherStateElement.textContent = 'Данные недоступны';
    updatedAtElement.textContent = 'попробуйте позже';
    sceneCaptionElement.textContent = 'Не удалось поймать этот кадр';
    tempElement.textContent = '—';
    feelsLikeElement.textContent = '—';
    windElement.textContent = '—';
    windDirectionElement.textContent = 'нет данных';
    precipitationLabel.textContent = 'нет данных';
    animeElement.style.backgroundImage = "url('./img/winter.png')";
    dailyForecastElement.innerHTML = '<div class="forecast-loading">Прогноз на дни временно недоступен.</div>';
    hourlyForecastElement.innerHTML = '<div class="forecast-loading">Почасовой прогноз временно недоступен.</div>';
}

async function loadWeather() {
    try {
        const [currentResponse, forecastResponse] = await Promise.all([fetch(CURRENT_API_URL), fetch(FORECAST_API_URL)]);
        if (!currentResponse.ok || !forecastResponse.ok) throw new Error('Weather API request failed');
        const [currentData, forecastData] = await Promise.all([currentResponse.json(), forecastResponse.json()]);
        renderWeather(currentData);
        renderDailyForecast(forecastData.list);
        renderHourlyForecast(forecastData.list);
    } catch (error) {
        console.error('Не удалось загрузить погоду:', error);
        renderError();
    }
}

loadWeather();
