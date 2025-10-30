@echo off
echo ========================================
echo    Supermarket AI Pro - Start Application
echo ========================================
echo.

echo Starting Django Backend...
cd backend
start "Django Backend" cmd /k "venv\Scripts\activate.bat && set YOLO_MODEL_PATH=C:\Users\Mohamed\Downloads\obb\logo_detector\weights\best.pt && python manage.py runserver 0.0.0.0:8000"

echo.
echo Starting React Frontend...
cd ..\frontend
start "React Frontend" cmd /k "npm start"

echo.
echo ========================================
echo    Application Started Successfully!
echo ========================================
echo.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
echo.
echo Press any key to exit...
pause >nul
