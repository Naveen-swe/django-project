from django.contrib import admin

from .models import Otp


@admin.register(Otp)
class OtpAdmin(admin.ModelAdmin):
    list_display = ('used_by', 'used_on', 'is_used', 'retry_count')
    list_filter = ('is_used',)
    search_fields = ('used_by',)
