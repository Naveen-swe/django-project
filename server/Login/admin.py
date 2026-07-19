from django.contrib import admin

from .models import Otp, UserProfile


@admin.register(Otp)
class OtpAdmin(admin.ModelAdmin):
    list_display = ('used_by', 'used_on', 'is_used', 'retry_count')
    list_filter = ('is_used',)
    search_fields = ('used_by',)


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('mobile_number', 'user_name', 'status', 'first_name', 'last_name', 'email', 'profile_image', 'updated_at')
    search_fields = ('mobile_number', 'user_name', 'first_name', 'last_name', 'email')
