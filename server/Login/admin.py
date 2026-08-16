from django.contrib import admin

from .models import LoginAttempt, Otp, UserProfile


@admin.register(Otp)
class OtpAdmin(admin.ModelAdmin):
    list_display = ('used_by', 'used_on', 'is_used', 'retry_count')
    list_filter = ('is_used',)
    search_fields = ('used_by',)


@admin.register(LoginAttempt)
class LoginAttemptAdmin(admin.ModelAdmin):
    list_display = ('mobile_number', 'failed_attempts', 'locked_until', 'updated_at')
    search_fields = ('mobile_number',)
    actions = ('unlock_accounts',)

    @admin.action(description='Unlock selected accounts')
    def unlock_accounts(self, request, queryset):
        unlocked_count = queryset.update(failed_attempts=0, locked_until=None)
        self.message_user(request, f'{unlocked_count} account(s) unlocked.')


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('mobile_number', 'user_name', 'status', 'first_name', 'last_name', 'email', 'profile_image', 'updated_at')
    search_fields = ('mobile_number', 'user_name', 'first_name', 'last_name', 'email')
