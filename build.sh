#!/usr/bin/env bash
set -o errexit

export DJANGO_SETTINGS_MODULE="${DJANGO_SETTINGS_MODULE:-config.settings.prod}"

pip install --upgrade pip
pip install -r requirements/prod.txt

python manage.py check --settings="$DJANGO_SETTINGS_MODULE"
python manage.py collectstatic --noinput --clear
python manage.py migrate --noinput

if python manage.py help setup_groups >/dev/null 2>&1; then
  python manage.py setup_groups
fi

if python manage.py help seed_core_data >/dev/null 2>&1; then
  python manage.py seed_core_data
fi

if python manage.py help seed_products >/dev/null 2>&1; then
  python manage.py seed_products
fi

if python manage.py help seed_news >/dev/null 2>&1; then
  python manage.py seed_news
fi

if python manage.py help seed_pages >/dev/null 2>&1; then
  python manage.py seed_pages
fi
