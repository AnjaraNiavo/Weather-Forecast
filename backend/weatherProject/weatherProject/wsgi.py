"""
WSGI config for weatherProject project.

It exposes the WSGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/5.2/howto/deployment/wsgi/
"""

import os
from forecast.views import load_models

from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'weatherProject.settings')

application = get_wsgi_application()

try: 
    load_models()

except Exception as e:
    print(f"Modeles: préchargement impossible: {e}")