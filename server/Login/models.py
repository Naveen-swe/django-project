from django.db import models


class Otp(models.Model):
    otp = models.CharField(max_length=128)
    used_by = models.CharField(max_length=10, db_index=True)
    used_on = models.DateTimeField(null=True, blank=True)
    is_used = models.BooleanField(default=False)
    retry_count = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = 'otp'
        ordering = ['-id']


class UserProfile(models.Model):
    mobile_number = models.CharField(max_length=10, unique=True, db_index=True)
    user_name = models.CharField(max_length=50, unique=True, null=True, blank=True)
    status = models.CharField(max_length=1, default='A')
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField()
    profile_image = models.FileField(upload_to='img/', blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'user_profile'
