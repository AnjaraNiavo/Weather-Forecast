import os
import time
import requests
import numpy as np
import pandas as pd
import pytz
import re
from datetime import datetime, timedelta
from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
import joblib

MODEL_PATH = settings.BASE_DIR / 'forecast' / 'models.joblib'

API_KEY = os.environ.get('OPENWEATHER_API_KEY', '')
BASE_URL = 'https://api.openweathermap.org/data/2.5/'

CSV_PATH = settings.BASE_DIR / 'forecast' / 'weather.csv'
TIMEZONE = pytz.timezone('Indian/Antananarivo')
OPEN_METEO = 'https://api.open-meteo.com/v1/forecast'

COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
           "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]

JOURS = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']

AQI_LEVELS = {
    1: ('Bon', "La qualité de l'air est bonne. Aucun risque pour la santé."),
    2: ('Correct', "La qualité de l'air est globalement acceptable. Les personnes très sensibles peuvent ressentir de légers symptômes."),
    3: ('Modéré', "Les personnes sensibles (asthme, enfants, personnes âgées) devraient limiter les efforts prolongés en extérieur."),
    4: ('Mauvais', "L'air est mauvais. Évitez les efforts en extérieur, surtout si vous êtes sensible."),
    5: ('Très mauvais', "L'air est très pollué. Restez à l'intérieur si possible."),
}

print(f"OPENWEATHER_API_KEY: {'SET' if API_KEY else 'NOT SET'}")

def get_air_quality(lat,lon):
    try:
        r =requests.get(f"{BASE_URL}air_pollution", params={'lat': lat, 'lon': lon, 'appid': os.getenv('OPENWEATHER_API_KEY')}, timeout=10)
        if r.status_code != 200:
            return None
        item = r.json()['list'][0]
        aqi = item['main']['aqi']
        label, message = AQI_LEVELS.get(aqi, ('Inconnu', 'Données indisponibles.'))
        return {
            'aqi': aqi,
            'label':label,
            'message': message,
            'pm2_5': item['components'].get('pm2_5'),
        }
    except (requests.RequestException,IndexError):
        return None
    
def wmo_to_owm(code):
    """Convertit les codes météo Open-Meteo vers ceux d'OpenWeatherMap
    (pour que les icônes de React continuent de marcher)."""
    if code == 0:
        return 800
    if code in (1, 2):
        return 801
    if code == 3:
        return 804
    if code in (45, 48):
        return 741
    if 51 <= code <= 57:
        return 300
    if 61 <= code <= 67 or 80 <= code <= 82:
        return 500
    if 71 <= code <= 77 or code in (85, 86):
        return 600
    if code >= 95:
        return 200
    return 804

def get_forecast_details(lat,lon):
    try:
        r = requests.get(OPEN_METEO, params={
            'latitude': lat, 'longitude': lon,
            'hourly': 'temperature_2m,relative_humidity_2m,'
                      'precipitation_probability,wind_speed_10m',
            'daily': 'weather_code,temperature_2m_max,temperature_2m_min',
            'timezone': 'Indian/Antananarivo',
            'forecast_days': 8}, timeout=10)
    except requests.RequestException as e:
        print('FORECAST EXCEPTION', e)
        return None
    if r.status_code != 200:
        print('FORECAST ERREUR', r.status_code, r.text[:200])
        return None

    j = r.json()
    h, d = j['hourly'], j['daily']
    i = datetime.now(TIMEZONE).hour  # l'index 0 = aujourd'hui à 00 h

    hourly = []
    for k in range(1, 8):
        idx = i + 3 * k
        hourly.append({
            'label': f"{h['time'][idx][11:13]} h",
            'temp': round(h['temperature_2m'][idx]),
            'rain': round(h['precipitation_probability'][idx] or 0),
            'wind': round(h['wind_speed_10m'][idx]),
            'humidity': round(h['relative_humidity_2m'][idx]),
        })

    daily = []
    for k in range(len(d['time'])):
        date = datetime.strptime(d['time'][k], '%Y-%m-%d')
        daily.append({
            'day': JOURS[date.weekday()],
            'high': round(d['temperature_2m_max'][k]),
            'low': round(d['temperature_2m_min'][k]),
            'code': wmo_to_owm(d['weather_code'][k]),
        })

    temps24 = h['temperature_2m'][i:i + 24]
    return {'hourly': hourly, 'daily': daily,
            'range': (round(min(temps24)), round(max(temps24)))}



# Caches : modèles entraînés UNE fois, villes rafraîchies toutes les 10 min
_cache = {}
_nearby_cache = {}


# ---------- Titre selon la météo (code OpenWeatherMap) ----------
def weather_title(code):
    if 200 <= code < 300:
        return 'Storm with Heavy Rain'
    if 300 <= code < 400:
        return 'Light Drizzle'
    if code in (502, 503, 504):
        return 'Heavy Rain'
    if 500 <= code < 600:
        return 'Rain'
    if 600 <= code < 700:
        return 'Snow'
    if 700 <= code < 800:
        return 'Foggy Morning'
    if code == 800:
        return 'Clear Sky'
    if code in (801, 802):
        return 'Few Clouds'
    return 'Cloudy'


# ---------- OpenWeatherMap ----------
_weather_cache = {}


def get_current_weather(city):
    if ',' not in city:
        city = f"{city},MG"

    key = city.lower()
    hit = _weather_cache.get(key)
    if hit and time.time() - hit['time'] < 600:
        return hit['data']

    try:
        r = requests.get(f"{BASE_URL}weather", params={
            'q': city, 'appid': API_KEY, 'units': 'metric'}, timeout=10)
    except requests.RequestException:
        return {'error': 'Service météo indisponible', 'status': 503}
    if r.status_code != 200:
        return {'error': r.json().get('message', 'Erreur API'), 'status': r.status_code}

    d = r.json()
    result = {
        'city': d['name'], 'country': d['sys']['country'],
        'lat': d['coord']['lat'], 'lon': d['coord']['lon'],
        'current_temp': round(d['main']['temp']),
        'feels_like': round(d['main']['feels_like']),
        'temp_min': round(d['main']['temp_min']),
        'temp_max': round(d['main']['temp_max']),
        'humidity': d['main']['humidity'],
        'pressure': d['main']['pressure'],
        'description': d['weather'][0]['description'],
        'weather_code': d['weather'][0]['id'],
        'wind_speed': d['wind'].get('speed', 0),
        'wind_deg': d['wind'].get('deg', 0),
    }

    if len(_weather_cache) > 500:
        _weather_cache.clear()
    _weather_cache[key] = {'time': time.time(), 'data': result}
    return result

def get_day_range(lat,lon):
    """Min et max des 24 prochaines heures."""
    try:
        r = requests.get(OPEN_METEO, params={
            'latitude': lat, 'longitude': lon,
            'hourly': 'temperature_2m', 'forecast_days': 2,
            'timezone': 'Indian/Antananarivo'}, timeout=10)
    except requests.RequestException:
        return None
    if r.status_code != 200:
        return None
    temps = r.json()['hourly']['temperature_2m']
    h = datetime.now(TIMEZONE).hour
    window = [t for t in temps[h:h + 24] if t is not None]
    if not window:
        return None
    return round(min(window)), round(max(window))

    if r.status_code != 200:
         return None

    temps = [e['main']['temp'] for e in r.json().get('list',[])]

    if not temps:
         return None

    return round(min(temps)), round(max(temps))

def get_nearby_weather(lat, lon, n=7):
    """Météo des villes malgaches proches d'un point ."""
    key = (round(lat, 1), round(lon, 1))
    hit = _nearby_cache.get(key)
    if hit and time.time() - hit['time'] < 600:
        return hit['data']

    try:
        r = requests.get(f"{BASE_URL}find", params={
            'lat': lat, 'lon': lon, 'cnt': 30,
            'appid': API_KEY, 'units': 'metric'}, timeout=10)
    except requests.RequestException:
        return []
    if r.status_code != 200:
        return []

    selected = [c for c in r.json().get('list', [])
                if c.get('sys', {}).get('country') == 'MG'][:n]

    with ThreadPoolExecutor(max_workers=7) as ex:
        ranges = list(ex.map(
            lambda c: get_day_range(c['coord']['lat'], c['coord']['lon']),
            selected))

    out = []
    for c, rng in zip(selected, ranges):
        low, high = rng if rng else (round(c['main']['temp_min']),
                                     round(c['main']['temp_max']))
        out.append({'name': c['name'], 'temp': round(c['main']['temp']),
                    'high': high, 'low': low})

    _nearby_cache[key] = {'time': time.time(), 'data': out}
    return out

# ---------- Modèles ----------
def load_models():
    print('MODELES : load_models appelée', flush=True)
    if _cache:
        print('MODELES : déjà en mémoire', flush=True)
        return _cache

    if os.path.exists(MODEL_PATH):
        print('MODELES : fichier trouvé, chargement', MODEL_PATH, flush=True)
        _cache.update(joblib.load(MODEL_PATH))
        return _cache

    print('MODELES : pas de fichier, début de l\'entraînement', flush=True)
    print('MODELES : lecture du CSV', CSV_PATH, flush=True)
    df = pd.read_csv(CSV_PATH).dropna().drop_duplicates()
    print('MODELES : CSV lu,', len(df), 'lignes', flush=True)

    le = LabelEncoder()
    df['WindGustDir'] = le.fit_transform(df['WindGustDir'])
    df['RainTomorrow'] = LabelEncoder().fit_transform(df['RainTomorrow'])

    features = ['MinTemp', 'MaxTemp', 'WindGustDir', 'WindGustSpeed',
                'Humidity', 'Pressure', 'Temp']
    X, y = df[features], df['RainTomorrow']
    Xtr, _, ytr, _ = train_test_split(X, y, test_size=0.2, random_state=42)

    print('MODELES : entraînement du modèle de pluie...', flush=True)
    rain = RandomForestClassifier(n_estimators=100, random_state=42).fit(Xtr, ytr)
    print('MODELES : modèle de pluie prêt', flush=True)

    def reg(col):
        Xr = df[col].values[:-1].reshape(-1, 1)
        yr = df[col].values[1:]
        return RandomForestRegressor(n_estimators=100, random_state=42).fit(Xr, yr)

    print('MODELES : entraînement température et humidité...', flush=True)
    _cache.update(rain=rain, le=le, temp=reg('Temp'), hum=reg('Humidity'))
    joblib.dump(dict(_cache), MODEL_PATH, compress=3)
    print('MODELES : fichier enregistré ->', MODEL_PATH, flush=True)
    return _cache

def predict_future(model, start, n=5):
    out, cur = [], start
    for _ in range(n):
        cur = model.predict(np.array([[cur]]))[0]
        out.append(round(float(cur), 1))
    return out


# ---------- Vue API ----------
@api_view(['GET'])
def forecast(request):
    city = request.GET.get('city', 'Antananarivo').strip()
    if not re.fullmatch(r"[\w\s'.,\-]{1,60}", city):
        return Response({'error': 'Nom de ville invalide', 'status': 400}, status=400)

    details = get_forecast_details(w['lat'],w['lon'])
    hourly,daily = [] , []

    if details:
        w['temp_min'], w['temp_max'] = details['range']
        hourly = [{'label': 'Maintenant', 'temp': w['current_temp'],
                   'rain': details['hourly'][0]['rain'],
                   'wind': round(w['wind_speed'] * 3.6),
                   'humidity': w['humidity']}] + details['hourly']
        daily = details['daily']

    m = load_models()
    compass = COMPASS[int((w['wind_deg'] % 360) / 22.5 + 0.5) % 16]
    try:
        dir_enc = int(m['le'].transform([compass])[0])
    except ValueError:
        dir_enc = -1

    row = pd.DataFrame([{
        'MinTemp': w['temp_min'], 'MaxTemp': w['temp_max'],
        'WindGustDir': dir_enc, 'WindGustSpeed': w['wind_speed'],
        'Humidity': w['humidity'], 'Pressure': w['pressure'],
        'Temp': w['current_temp']}])
    rain = bool(m['rain'].predict(row)[0])

    # Probabilité de pluie en % (classe 1 = pluie demain)
    proba = m['rain'].predict_proba(row)[0]
    rain_probability = round(float(proba[1]) * 100, 1) if len(proba) > 1 else 0.0

    now = datetime.now(TIMEZONE)
    start = now.replace(minute=0, second=0, microsecond=0) + timedelta(hours=1)
    times = [(start + timedelta(hours=i)).strftime('%H:00') for i in range(5)]

    return Response({
        'title': weather_title(w['weather_code']),
        'date': now.isoformat(),
        'current': {
            **w,
            'wind_direction': compass,
            'wind_kmh': round(w['wind_speed'] * 3.6, 1),
            'temp_range': round((w['temp_max'] - w['temp_min']) / 2),
        },
        'rain_prediction': rain,
        'rain_probability': rain_probability,
        'forecast': {
            'times': times,
            'temperature': predict_future(m['temp'], w['current_temp']),
            'humidity': predict_future(m['hum'], w['humidity']),
        },
         'details': {'hourly': hourly, 'daily': daily},
        'cities': get_nearby_weather(w['lat'], w['lon']),
        'air_quality': get_air_quality(w['lat'], w['lon']),
    })