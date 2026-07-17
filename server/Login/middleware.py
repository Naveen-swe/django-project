from django.http import JsonResponse


class RequireAuthMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        public_paths = {
            '/api/getotp/',
            '/api/login/',
            '/api/logout/',
            '/admin/',
        }

        if request.path in public_paths:
            return self.get_response(request)

        if request.path.startswith('/api/') and not request.session.get('is_authenticated'):
            return JsonResponse({'message': 'Authentication required.'}, status=401)

        return self.get_response(request)
