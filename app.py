import os
import requests
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from us_cities import US_CITIES

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)

# OpenWeatherMap API key
API_KEY = os.getenv('OPENWEATHER_API_KEY')
BASE_URL = 'https://api.openweathermap.org/data/2.5/weather'


@app.route('/')
def index():
    """Render the main page"""
    return render_template('index.html')


@app.route('/api/cities', methods=['GET'])
def get_cities():
    """
    Returns a list of cities that match the search query.
    Query parameter: q (search string)
    """
    query = request.args.get('q', '').lower()
    
    if not query:
        return jsonify([])
    
    # Filter cities that start with or contain the query
    matches = [city for city in US_CITIES if query in city.lower()]
    # Limit to 10 results for better UX
    return jsonify(matches[:10])


@app.route('/api/weather', methods=['GET'])
def get_weather():
    """
    Fetches weather data for a given city.
    Query parameter: city (city name)
    """
    city = request.args.get('city', '').strip()
    
    if not city:
        return jsonify({'error': 'City name is required'}), 400
    
    if not API_KEY:
        return jsonify({'error': 'API key not configured. Please set OPENWEATHER_API_KEY environment variable'}), 500
    
    try:
        # Make API request to OpenWeatherMap
        params = {
            'q': f"{city},US",  # Specify US to filter to USA cities
            'appid': API_KEY,
            'units': 'imperial'  # Use Fahrenheit
        }
        
        response = requests.get(BASE_URL, params=params, timeout=5)
        
        if response.status_code == 404:
            return jsonify({'error': f'City "{city}" not found'}), 404
        elif response.status_code != 200:
            return jsonify({'error': 'Failed to fetch weather data'}), response.status_code
        
        data = response.json()
        
        # Extract relevant weather information
        weather_info = {
            'city': data['name'],
            'state': data.get('sys', {}).get('country', 'US'),
            'temperature': round(data['main']['temp']),
            'feels_like': round(data['main']['feels_like']),
            'condition': data['weather'][0]['main'],
            'description': data['weather'][0]['description'],
            'humidity': data['main']['humidity'],
            'wind_speed': round(data['wind']['speed'], 1),
            'icon': data['weather'][0]['icon']
        }
        
        return jsonify(weather_info)
    
    except requests.exceptions.Timeout:
        return jsonify({'error': 'Request timed out. Please try again.'}), 500
    except requests.exceptions.RequestException as e:
        return jsonify({'error': f'Error fetching weather data: {str(e)}'}), 500
    except KeyError:
        return jsonify({'error': 'Unexpected response format from weather API'}), 500


@app.errorhandler(404)
def not_found(e):
    """Handle 404 errors"""
    return jsonify({'error': 'Page not found'}), 404


@app.errorhandler(500)
def server_error(e):
    """Handle 500 errors"""
    return jsonify({'error': 'Internal server error'}), 500


if __name__ == '__main__':
    port = int(os.getenv('PORT', 8000))
    app.run(debug=True, host='0.0.0.0', port=port)
