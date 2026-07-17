import json
import secrets
from datetime import datetime, timezone

import jwt
from django.conf import settings
from django.http import JsonResponse
from django.shortcuts import redirect
from django.utils import timezone as django_timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from .models import Otp


def get_payload(request):
    try:
        payload = json.loads(request.body)
    except json.JSONDecodeError:
        return None

    return payload if isinstance(payload, dict) else None


def get_mobile_number(payload):
    return ''.join(filter(str.isdigit, payload.get('mobileNumber', '')))


@csrf_exempt
@require_POST
def get_otp_view(request):
    payload = get_payload(request)

    if payload is None:
        return JsonResponse({'message': 'Request body must be a JSON object.'}, status=400)

    mobile_number = get_mobile_number(payload)

    if len(mobile_number) != 10:
        return JsonResponse({'message': 'Enter a valid 10-digit mobile number.'}, status=400)

    Otp.objects.filter(used_by=mobile_number, is_used=False).update(
        is_used=True,
        used_on=django_timezone.now(),
    )
    otp_code = f'{secrets.randbelow(1_000_000):06d}'
    Otp.objects.create(
        used_by=mobile_number,
        otp=otp_code,
    )

    # Send otp_code through the configured SMS provider here. Never return it in production.
    return JsonResponse({'message': 'OTP has been generated and sent to your mobile number.'})


@csrf_exempt
@require_POST
def login_view(request):
    payload = get_payload(request)

    if payload is None:
        return JsonResponse({'message': 'Request body must be a JSON object.'}, status=400)

    mobile_number = get_mobile_number(payload)
    otp = str(payload.get('otp', '')).strip()

    if len(mobile_number) != 10 or not otp.isdigit() or len(otp) != 6:
        return JsonResponse(
            {'message': 'Enter a valid 10-digit mobile number and 6-digit OTP.'},
            status=400,
        )

    otp_record = Otp.objects.filter(used_by=mobile_number, is_used=False).first()

    if not otp_record:
        return JsonResponse({'message': 'No active OTP found. Request a new OTP.'}, status=400)

    if otp_record.otp != otp:
        otp_record.retry_count += 1
        otp_record.save(update_fields=['retry_count'])
        return JsonResponse({'message': 'Invalid OTP.'}, status=400)

    otp_record.is_used = True
    otp_record.used_on = django_timezone.now()
    otp_record.save(update_fields=['is_used', 'used_on'])

    now = datetime.now(timezone.utc)
    access_token = jwt.encode(
        {
            'sub': mobile_number,
            'iat': now,
            'exp': now + settings.JWT_ACCESS_TOKEN_LIFETIME,
        },
        settings.SECRET_KEY,
        algorithm='HS256',
    )

    request.session['mobile_number'] = mobile_number
    request.session['access_token'] = access_token
    request.session['is_authenticated'] = True

    return JsonResponse(
        {
            'accessToken': access_token,
            'tokenType': 'Bearer',
            'message': 'Login successful.',
        }
    )


@csrf_exempt
@require_POST
def logout_view(request):
    request.session.flush()
    return JsonResponse({'message': 'Logout successful.'})


@csrf_exempt
def dashboard_view(request):
    if not request.session.get('is_authenticated'):
        return JsonResponse({'message': 'Authentication required.'}, status=401)

    return JsonResponse({'mobileNumber': request.session.get('mobile_number', '')})
