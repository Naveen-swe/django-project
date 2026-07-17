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
