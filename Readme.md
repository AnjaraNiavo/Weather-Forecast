# Forecast

Forecast est une application web de prévisions météorologiques pour Madagascar. Elle combine les données actuelles d'OpenWeatherMap, des villes voisines et des modèles de machine learning entraînés à partir d'un jeu de données local.

## Fonctionnalités

- Recherche météorologique par ville malgache
- Affichage de la température, du ressenti, de l'humidité, de la pression et du vent
- Prédiction de la probabilité de pluie pour le lendemain
- Prévisions de température et d'humidité sur plusieurs étapes
- Liste des villes voisines avec leurs températures
- Interface adaptée aux écrans mobiles et de bureau

## Technologies

### Frontend

- React 19
- Vite
- Tailwind CSS
- JavaScript
- Fetch API

### Backend

- Python
- Django 5.2
- Django REST Framework
- scikit-learn
- pandas
- NumPy
- OpenWeatherMap API

## Structure du projet

```text
Forecast/
├── backend/
│   ├── requirements.txt
│   └── weatherProject/
│       ├── manage.py
│       ├── .env
│       ├── forecast/
│       │   ├── weather.csv
│       │   └── views.py
│       └── weatherProject/
│           └── settings.py
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
```

## Prérequis

- Python 3.11 ou compatible
- Node.js et npm
- Une clé API OpenWeatherMap

## Installation

Depuis la racine du projet :

### 1. Configurer le backend

```powershell
cd backend
python -m venv env
.\env\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
pip install django-cors-headers python-dotenv
```

Créez ensuite le fichier `backend/weatherProject/.env` avec :

```env
OPENWEATHER_API_KEY=votre_cle_openweathermap
```

> Ne partagez jamais votre clé API et ne l'ajoutez pas au dépôt Git.

Préparez la base Django :

```powershell
cd weatherProject
python manage.py migrate
```

### 2. Configurer le frontend

Dans un autre terminal, depuis la racine du projet :

```powershell
cd frontend
npm install
```

L'URL de l'API peut être surchargée avec une variable d'environnement :

```env
VITE_API_URL=http://127.0.0.1:8000/api/forecast/
```

Sans cette variable, le frontend utilise `http://127.0.0.1:8000/api/forecast/` par défaut.

## Démarrage

Dans le terminal du backend :

```powershell
cd backend\weatherProject
python manage.py runserver
```

Dans le terminal du frontend :

```powershell
cd frontend
npm run dev
```

- Frontend : http://localhost:5173
- Backend : http://127.0.0.1:8000
- API météo : http://127.0.0.1:8000/api/forecast/?city=Antananarivo

## Point d'accès de l'API

### Prédictions météorologiques

```text
GET /api/forecast/?city=<ville>
```

Exemple :

```text
GET /api/forecast/?city=Toamasina
```

La réponse contient notamment :

- les conditions actuelles
- la température ressentie
- les températures minimale et maximale
- l'humidité et la pression
- la vitesse et la direction du vent
- la prédiction de pluie et sa probabilité
- les prévisions de température et d'humidité
- les villes avoisinantes

## Modèle de prédiction

Le backend utilise le fichier `weather.csv` pour entraîner des modèles scikit-learn :

- `RandomForestClassifier` pour déterminer si il pourrait pleuvoir demain
- `RandomForestRegressor` pour prévoir les températures et niveaux d'humidité

Les modèles sont mis en cache après leur premier entraînement afin d'éviter de les réentraîner à chaque requête.

## Scripts frontend

Depuis le dossier `frontend` :

```powershell
npm run dev      # Serveur de développement
npm run build    # Génération de la version de production
npm run preview  # Prévisualisation locale de la version de production
npm run lint     # Analyse du code avec Oxlint
```

## Tests

Pour lancer les tests Django :

```powershell
cd backend\weatherProject
python manage.py test
```

## Sécurité

Avant un déploiement, remplacez les paramètres de développement du backend :

- configurez une clé Django secrète sécurisée
- désactivez `DEBUG`
- ajoutez les domaines autorisés à `ALLOWED_HOSTS`
- configurez les origines frontend dans `CORS_ALLOWED_ORIGINS`
- conservez `OPENWEATHER_API_KEY` dans des variables d'environnement
