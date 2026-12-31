@echo off
rem Galit ni Misis - local launcher (serves this folder on http://localhost:4173)
cd /d "%~dp0"
start "" "http://localhost:4173/"
where py >nul 2>nul
if %errorlevel%==0 (
  py -m http.server 4173 --bind 127.0.0.1
) else (
  python -m http.server 4173 --bind 127.0.0.1
)
