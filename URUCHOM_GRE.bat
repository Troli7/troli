@echo off
title Czolko 3D Studio - Serwer
cd /d "%~dp0"
echo Uruchamianie Czolko 3D Studio...
start "" http://localhost:3000
node server.js
pause
