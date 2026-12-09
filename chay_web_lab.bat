@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   GIAI MA BO NAO MAY TINH - BO MON KHMT (NTTU)
echo   Dang khoi chay may chu tai http://127.0.0.1:8088
echo ============================================================
echo.
python server.py 8088 --open
pause
