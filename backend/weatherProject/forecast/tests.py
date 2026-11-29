from django.test import TestCase
from unittest.mock import patch


class ForecastErrorTests(TestCase):
    def test_weather_error_returns_without_reading_coordinates(self):
        error = {'error': 'Ville introuvable', 'status': 404}
        with patch('forecast.views.get_current_weather', return_value=error), \
                patch('forecast.views.get_day_range') as get_day_range:
            response = self.client.get('/api/forecast/', {'city': 'Inconnue'})

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), error)
        get_day_range.assert_not_called()
