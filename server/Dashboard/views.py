import json
import re
import secrets
from datetime import datetime, timezone

import jwt
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.http import JsonResponse
from django.utils import timezone as django_timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

def get_payload(request):
    try:
        payload = json.loads(request.body)
    except json.JSONDecodeError:
        return None

    return payload if isinstance(payload, dict) else None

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