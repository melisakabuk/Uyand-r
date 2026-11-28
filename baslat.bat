@echo off
REM Uyandir - iki yerel sunucuyu baslatir: statik site (8000) ve watsonx proxy (8787), sonra tarayicida acar.
REM Anahtar yoksa (.env.local ya da ortam degiskeni) proxy "kapali" modda calisir; uygulama cevrim disi mod ile acilir.
cd /d "%~dp0"
set "PY=python"
where py >nul 2>nul && set "PY=py"
start "Uyandir watsonx proxy" %PY% proxy.py
start "" "http://127.0.0.1:8000/index.html"
%PY% -m http.server 8000 --bind 127.0.0.1
