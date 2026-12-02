@echo off
REM Запуск сайта на Windows двойным щелчком
chcp 65001 >nul
cd /d "%~dp0"
REM 1) Проверка, что установлен Node.js
where node >nul 2>nul || (echo Node.js не установлен. Скачайте его с https://nodejs.org и запустите start.bat ещё раз. & pause & exit /b)
REM 2) Первый запуск: установить json-server
if not exist node_modules (echo Устанавливаю json-server... & call npm install)
REM 3) Открыть сайт в браузере и запустить сервер
echo Сайт: http://127.0.0.1:3000  (закройте это окно, чтобы остановить сервер)
start "" http://127.0.0.1:3000
call npm start
pause
