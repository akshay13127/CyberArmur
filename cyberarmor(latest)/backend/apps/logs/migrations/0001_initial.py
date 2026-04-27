from django.db import migrations


class Migration(migrations.Migration):
    """
    The logs app stores data in MongoDB via pymongo (no Django ORM models).
    This empty migration satisfies Django's migration system.
    """

    initial = True
    dependencies = []
    operations = []
