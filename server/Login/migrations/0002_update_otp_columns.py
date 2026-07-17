from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('Login', '0001_initial'),
    ]

    operations = [
        migrations.RenameField(
            model_name='otp',
            old_name='mobile_number',
            new_name='used_by',
        ),
        migrations.RenameField(
            model_name='otp',
            old_name='code_hash',
            new_name='otp',
        ),
        migrations.RemoveField(
            model_name='otp',
            name='created_at',
        ),
        migrations.RemoveField(
            model_name='otp',
            name='expires_at',
        ),
        migrations.AddField(
            model_name='otp',
            name='retry_count',
            field=models.PositiveSmallIntegerField(default=0),
        ),
        migrations.AddField(
            model_name='otp',
            name='used_on',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AlterModelOptions(
            name='otp',
            options={'ordering': ['-id']},
        ),
    ]
