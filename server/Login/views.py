import json
import logging
import re
import secrets
from datetime import datetime, timedelta, timezone
from math import ceil

import jwt
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.http import JsonResponse
from django.utils import timezone as django_timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from .models import Otp, UserProfile

logger = logging.getLogger(__name__)


def otp_expired(otp_record, now=None):
    """Return whether an OTP is older than the configured validity period."""
    now = now or django_timezone.now()
    expires_at = otp_record.created_on + timedelta(seconds=settings.OTP_EXPIRY_SECONDS)
    return now >= expires_at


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
        logger.info('otp_request_failed reason=invalid_json')
        return JsonResponse({'message': 'Request body must be a JSON object.'}, status=400)

    mobile_number = get_mobile_number(payload)

    if len(mobile_number) != 10:
        logger.info('otp_request_failed reason=invalid_mobile_number mobile_number_suffix=%s', mobile_number[-4:])
        return JsonResponse({'message': 'Enter a valid 10-digit mobile number.'}, status=400)

    now = django_timezone.now()
    active_otp = Otp.objects.filter(used_by=mobile_number, is_used=False).first()

    if active_otp and active_otp.retry_count >= 3:
        logger.warning('login_failed reason=otp_retry_limit_exceeded mobile_number_suffix=%s', mobile_number[-4:])
        return JsonResponse({'message': 'OTP retry limit exceeded. Your Account is locked for 24 hours.'}, status=400)

    if active_otp and not otp_expired(active_otp, now):
        expires_at = active_otp.created_on + timedelta(seconds=settings.OTP_EXPIRY_SECONDS)
        seconds_remaining = max(1, ceil((expires_at - now).total_seconds()))
        return JsonResponse(
            {
                'message': f'Please wait {seconds_remaining} seconds before resending the OTP.',
                'retryAfterSeconds': seconds_remaining,
            },
            status=429,
        )

    Otp.objects.filter(used_by=mobile_number, is_used=False).update(
        is_used=True,
        used_on=now,
    )
    otp_code = f'{secrets.randbelow(1_000_000):06d}'
    Otp.objects.create(
        used_by=mobile_number,
        otp=otp_code,
    )
    logger.info('otp_generated mobile_number_suffix=%s', mobile_number[-4:])

    # Send otp_code through the configured SMS provider here. Never return it in production.
    return JsonResponse({
        'message': 'OTP has been generated and sent to your mobile number.',
        'expiresInSeconds': settings.OTP_EXPIRY_SECONDS,
    })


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
        logger.warning('login_failed reason=no_active_otp mobile_number_suffix=%s', mobile_number[-4:])
        return JsonResponse({'message': 'No active OTP found. Request a new OTP.'}, status=400)

    if otp_expired(otp_record):
        otp_record.is_used = True
        otp_record.used_on = django_timezone.now()
        otp_record.save(update_fields=['is_used', 'used_on'])
        logger.warning('login_failed reason=expired_otp mobile_number_suffix=%s', mobile_number[-4:])
        return JsonResponse({'message': 'This OTP has expired. Request a new OTP.'}, status=400)

    if otp_record.retry_count >= 3:
        logger.warning('login_failed reason=otp_retry_limit_exceeded mobile_number_suffix=%s', mobile_number[-4:])
        return JsonResponse({'message': 'OTP retry limit exceeded. Your Account is locked for 24 hours.'}, status=400)

    if otp_record.otp != otp:
        otp_record.retry_count += 1
        otp_record.save(update_fields=['retry_count'])
        logger.warning('login_failed reason=invalid_otp mobile_number_suffix=%s', mobile_number[-4:])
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
    logger.info('login_succeeded mobile_number_suffix=%s', mobile_number[-4:])

    profile_complete = UserProfile.objects.filter(
        mobile_number=mobile_number,
        user_name__isnull=False,
    ).exists()

    return JsonResponse(
        {
            'accessToken': access_token,
            'tokenType': 'Bearer',
            'message': 'Login successful.',
            'profileComplete': profile_complete,
        }
    )


@csrf_exempt
@require_POST
def logout_view(request):
    mobile_number = request.session.get('mobile_number', '')
    request.session.flush()
    logger.info('logout_succeeded mobile_number_suffix=%s', mobile_number[-4:] if mobile_number else 'unknown')
    return JsonResponse({'message': 'Logout successful.'})


@csrf_exempt
@require_POST
def profile_view(request):
    payload = request.POST if request.content_type.startswith('multipart/form-data') else get_payload(request)

    if payload is None:
        return JsonResponse({'message': 'Request body must be a JSON object.'}, status=400)

    first_name = str(payload.get('firstName', '')).strip()
    last_name = str(payload.get('lastName', '')).strip()
    email = str(payload.get('email', '')).strip().lower()
    user_name = str(payload.get('userName', '')).strip().lower()
    profile_image = request.FILES.get('profileImage')

    if not first_name or not last_name or not email or not user_name:
        return JsonResponse({'message': 'Username, first name, last name, and email are required.'}, status=400)

    if not re.fullmatch(r'[a-z0-9_]{3,50}', user_name):
        return JsonResponse({'message': 'Username must have 3–50 lowercase letters, numbers, or underscores.'}, status=400)

    try:
        validate_email(email)
    except ValidationError:
        return JsonResponse({'message': 'Enter a valid email address.'}, status=400)

    if profile_image:
        if not profile_image.content_type.startswith('image/'):
            return JsonResponse({'message': 'Please upload a valid image file.'}, status=400)
        if profile_image.size > 5 * 1024 * 1024:
            return JsonResponse({'message': 'Profile image must be 5 MB or smaller.'}, status=400)

    profile, _ = UserProfile.objects.get_or_create(mobile_number=request.session['mobile_number'])
    if UserProfile.objects.exclude(pk=profile.pk).filter(user_name=user_name).exists():
        return JsonResponse({'message': 'That username is already in use.'}, status=400)

    profile.user_name = user_name
    profile.first_name = first_name
    profile.last_name = last_name
    profile.email = email
    if profile_image:
        profile.profile_image = profile_image
    profile.save()
    logger.info('profile_saved mobile_number_suffix=%s', request.session['mobile_number'][-4:])

    return JsonResponse({
        'message': 'Personal details saved successfully.',
        'profile': {
            'firstName': profile.first_name,
            'userName': profile.user_name,
            'lastName': profile.last_name,
            'email': profile.email,
            'imageUrl': request.build_absolute_uri(profile.profile_image.url) if profile.profile_image else '',
        },
    })


@csrf_exempt
def dashboard_view(request):
    if not request.session.get('is_authenticated'):
        return JsonResponse({'message': 'Authentication required.'}, status=401)

    profile = UserProfile.objects.filter(mobile_number=request.session['mobile_number']).first()
    return JsonResponse({
        'mobileNumber': request.session.get('mobile_number', ''),
        'profile': (
            {
                'firstName': profile.first_name,
                'userName': profile.user_name,
                'lastName': profile.last_name,
                'email': profile.email,
                'imageUrl': request.build_absolute_uri(profile.profile_image.url) if profile.profile_image else '',
            }
            if profile else None
        ),
    })
