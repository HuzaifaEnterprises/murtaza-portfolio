@echo off
cd /d "%~dp0"
set SCRIPT=%1
if "%SCRIPT%"=="" set SCRIPT=invoices-25
python start.py %SCRIPT%
if exist output start "" output
pause
