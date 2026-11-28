@echo off
REM Uyandir - yerel sunucuyu baslatir ve tarayicida acar
cd /d "%~dp0"
start "" "http://127.0.0.1:8000/index.html"
where py >nul 2>nul && (py -m http.server 8000 --bind 127.0.0.1) || (python -m http.server 8000 --bind 127.0.0.1)
