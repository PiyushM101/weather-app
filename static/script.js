// DOM Elements
const cityInput = document.getElementById('city-input');
const suggestionsList = document.getElementById('suggestions');
const searchBtn = document.getElementById('search-btn');
const weatherResult = document.getElementById('weather-result');
const errorMessage = document.getElementById('error-message');
const loadingDiv = document.getElementById('loading');

let selectedCity = '';
let currentSuggestions = [];
let selectedSuggestionIndex = -1;

// Event listeners
cityInput.addEventListener('input', handleCityInput);
cityInput.addEventListener('keydown', handleKeyDown);
searchBtn.addEventListener('click', fetchWeather);

// Fetch city suggestions as user types
async function handleCityInput(e) {
    const query = e.target.value.trim();
    selectedCity = '';
    
    if (query.length < 1) {
        suggestionsList.classList.remove('active');
        return;
    }

    try {
        const response = await fetch(`/api/cities?q=${encodeURIComponent(query)}`);
        const cities = await response.json();
        
        currentSuggestions = cities;
        selectedSuggestionIndex = -1;
        
        if (cities.length > 0) {
            displaySuggestions(cities);
        } else {
            suggestionsList.classList.remove('active');
        }
    } catch (error) {
        console.error('Error fetching city suggestions:', error);
        suggestionsList.classList.remove('active');
    }
}

// Display city suggestions
function displaySuggestions(cities) {
    suggestionsList.innerHTML = '';
    
    cities.forEach((city, index) => {
        const li = document.createElement('li');
        li.textContent = city;
        li.dataset.index = index;
        li.addEventListener('click', () => selectSuggestion(city));
        suggestionsList.appendChild(li);
    });
    
    suggestionsList.classList.add('active');
}

// Handle keyboard navigation in suggestions
function handleKeyDown(e) {
    if (!suggestionsList.classList.contains('active')) {
        if (e.key === 'Enter') fetchWeather();
        return;
    }

    const items = suggestionsList.querySelectorAll('li');
    
    if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedSuggestionIndex = Math.min(selectedSuggestionIndex + 1, items.length - 1);
        updateSelectedSuggestion(items);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedSuggestionIndex = Math.max(selectedSuggestionIndex - 1, -1);
        updateSelectedSuggestion(items);
    } else if (e.key === 'Enter') {
        e.preventDefault();
        if (selectedSuggestionIndex >= 0) {
            selectSuggestion(currentSuggestions[selectedSuggestionIndex]);
        } else {
            fetchWeather();
        }
    } else if (e.key === 'Escape') {
        suggestionsList.classList.remove('active');
    }
}

// Update highlighted suggestion
function updateSelectedSuggestion(items) {
    items.forEach((item, index) => {
        item.classList.toggle('selected', index === selectedSuggestionIndex);
    });
}

// Select a suggestion
function selectSuggestion(city) {
    selectedCity = city;
    cityInput.value = city;
    suggestionsList.classList.remove('active');
}

// Fetch weather for selected city
async function fetchWeather() {
    const city = selectedCity || cityInput.value.trim();
    
    if (!city) {
        showError('Please enter a city name');
        return;
    }

    clearError();
    loadingDiv.style.display = 'block';
    weatherResult.style.display = 'none';

    try {
        const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
        const data = await response.json();

        if (!response.ok) {
            showError(data.error || 'Failed to fetch weather data');
            loadingDiv.style.display = 'none';
            return;
        }

        displayWeather(data);
    } catch (error) {
        showError('Network error. Please try again.');
        console.error('Error fetching weather:', error);
    } finally {
        loadingDiv.style.display = 'none';
    }
}

// Display weather data
function displayWeather(data) {
    document.getElementById('city-name').textContent = `${data.city}, ${data.state}`;
    document.getElementById('temperature').textContent = data.temperature;
    document.getElementById('feels-like').textContent = data.feels_like;
    document.getElementById('condition').textContent = data.description;
    document.getElementById('humidity').textContent = data.humidity;
    document.getElementById('wind-speed').textContent = data.wind_speed;
    
    // Set weather icon from OpenWeatherMap
    document.getElementById('weather-icon').src = 
        `https://openweathermap.org/img/wn/${data.icon}@2x.png`;
    
    weatherResult.style.display = 'block';
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
}

// Clear error message
function clearError() {
    errorMessage.textContent = '';
    errorMessage.classList.remove('show');
}

// Close suggestions when clicking outside
document.addEventListener('click', (e) => {
    if (e.target !== cityInput) {
        suggestionsList.classList.remove('active');
    }
});
