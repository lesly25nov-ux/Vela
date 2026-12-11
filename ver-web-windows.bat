@echo off
cd /d "%~dp0frontend\dist"
start "" http://localhost:8080
python -m http.server 8080
pause
