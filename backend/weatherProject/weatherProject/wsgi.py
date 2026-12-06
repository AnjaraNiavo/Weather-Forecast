import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'weatherProject.settings')

application = get_wsgi_application()

# Chargement des modèles au démarrage, une fois Django initialisé.
# Tout est dans le try : si le préchargement échoue, le site démarre quand même.
try:
    from forecast.views import load_models

    load_models()
except Exception as e:
    print('MODELES : préchargement impossible', e, flush=True)