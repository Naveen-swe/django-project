import json

from django.test import TestCase
from django.urls import reverse

from .models import Otp


class AuthFlowTests(TestCase):
    def test_login_sets_session_and_logout_clears_it(self):
        Otp.objects.create(used_by='9876543210', otp='123456')

        response = self.client.post(
            reverse('login'),
            data=json.dumps({'mobileNumber': '9876543210', 'otp': '123456'}),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.session.get('mobile_number'), '9876543210')

        dashboard_response = self.client.get(reverse('dashboard'))
        self.assertEqual(dashboard_response.status_code, 200)
        self.assertEqual(dashboard_response.json()['mobileNumber'], '9876543210')

        logout_response = self.client.post(reverse('logout'))
        self.assertEqual(logout_response.status_code, 200)

        protected_response = self.client.get(reverse('dashboard'))
        self.assertEqual(protected_response.status_code, 401)
