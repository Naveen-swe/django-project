from unittest.mock import patch
import json
from datetime import timedelta

from django.http import HttpResponse
from django.test import RequestFactory, SimpleTestCase, TestCase
from django.urls import reverse
from django.utils import timezone

from config.middleware import RequestLoggingMiddleware

from .models import Otp


class AuthFlowTests(TestCase):
    def test_expired_otp_cannot_be_used(self):
        otp = Otp.objects.create(used_by='9876543210', otp='123456')
        Otp.objects.filter(pk=otp.pk).update(created_on=timezone.now() - timedelta(seconds=31))

        response = self.client.post(
            reverse('login'),
            data=json.dumps({'mobileNumber': '9876543210', 'otp': '123456'}),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()['message'], 'This OTP has expired. Request a new OTP.')
        otp.refresh_from_db()
        self.assertTrue(otp.is_used)

    def test_otp_cannot_be_resent_before_it_expires(self):
        Otp.objects.create(used_by='9876543210', otp='123456')

        response = self.client.post(
            reverse('get-otp'),
            data=json.dumps({'mobileNumber': '9876543210'}),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 429)
        self.assertIn('retryAfterSeconds', response.json())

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


class RequestLoggingMiddlewareTests(SimpleTestCase):
    def setUp(self):
        self.factory = RequestFactory()

    @patch('config.middleware.logger')
    def test_logs_request_and_returns_request_id(self, logger):
        middleware = RequestLoggingMiddleware(lambda request: HttpResponse(status=201))

        response = middleware(self.factory.post('/api/profile/', HTTP_X_REQUEST_ID='trace-123'))

        self.assertEqual(response['X-Request-ID'], 'trace-123')
        logger.info.assert_called_once()

    @patch('config.middleware.logger')
    def test_logs_unhandled_errors(self, logger):
        def raise_error(request):
            raise ValueError('unexpected')

        middleware = RequestLoggingMiddleware(raise_error)

        with self.assertRaises(ValueError):
            middleware(self.factory.get('/api/dashboard/'))

        logger.exception.assert_called_once()
