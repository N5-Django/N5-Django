@echo off
chcp 65001 >nul
cd /d "%~dp0.."

if not exist ".venv\Scripts\python.exe" (
    echo [LOI] Khong tim thay .venv\Scripts\python.exe.
    echo Vui long chay: python -m venv .venv ^&^& .venv\Scripts\pip install -r requirements.txt
    pause
    exit /b 1
)

if not exist ".env" (
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo [LUU Y] Da tao file .env tu .env.example.
        echo Vui long mo file .env, dien dung mat khau PostgreSQL va tao DB baolong_dev truoc khi chay!
        pause
        exit /b 1
    )
)

echo [1/5] Dang kiem tra ket noi PostgreSQL...
".venv\Scripts\python.exe" manage.py check --database default
if errorlevel 1 (
    echo [LOI] Chua ket noi duoc PostgreSQL.
    echo Hay tao DB PostgreSQL local ^(CREATE DATABASE baolong_dev;^) va kiem tra DATABASE_URL trong .env.
    pause
    exit /b 1
)

echo [2/5] Dang chay migrate database...
".venv\Scripts\python.exe" manage.py migrate --noinput
if errorlevel 1 (
    echo [LOI] Migrate that bai.
    pause
    exit /b 1
)

echo [3/5] Dang dong bo 4 nhom quyen mac dinh...
".venv\Scripts\python.exe" manage.py setup_groups
if errorlevel 1 (
    echo [LOI] setup_groups that bai.
    pause
    exit /b 1
)

echo [4/5] Dang dong bo du lieu mau Bao Long...
".venv\Scripts\python.exe" manage.py seed_core_data
if errorlevel 1 (
    echo [LOI] seed_core_data that bai.
    pause
    exit /b 1
)

echo.
echo [5/5] Khoi dong Django server local...
echo - Trang chinh : http://localhost:8000/
echo - Trang Admin : http://localhost:8000/admin/
echo - BCTN        : http://bctn2025.localhost:8000/ (hoac http://localhost:8000/bctn/)
echo - Healthz     : http://localhost:8000/healthz/
echo (Nhan Ctrl+C de dung server)
echo.

start "" /b cmd /c "timeout /t 2 /nobreak >nul && start "" http://localhost:8000/"
".venv\Scripts\python.exe" manage.py runserver
if errorlevel 1 pause
