@echo off
setlocal

set "ROOT_DIR=%~dp0"
set "APP_DIR=%ROOT_DIR%OPTICA.G2\mavenproject1\mavenproject1"
set "WAR_FILE=%APP_DIR%\target\mavenproject1-1.0-SNAPSHOT.war"
set "PAYARA_JAR=%USERPROFILE%\.m2\repository\fish\payara\extras\payara-micro\6.2024.10\payara-micro-6.2024.10.jar"
set "MVN_CMD=mvn"

where mvn >nul 2>nul
if errorlevel 1 (
    if exist "C:\Program Files\NetBeans-25\netbeans\java\maven\bin\mvn.cmd" (
        set "MVN_CMD=C:\Program Files\NetBeans-25\netbeans\java\maven\bin\mvn.cmd"
    )
)

if /I "%~1"=="build" goto do_build
if not exist "%WAR_FILE%" goto do_build
goto run_app

:do_build
echo Empaquetando proyecto...
call "%MVN_CMD%" -f "%APP_DIR%\pom.xml" -o -q package
if errorlevel 1 (
    call "%MVN_CMD%" -f "%APP_DIR%\pom.xml" -q package
    if errorlevel 1 exit /b 1
)

:run_app
if not exist "%PAYARA_JAR%" (
    echo Descargando Payara Micro...
    call "%MVN_CMD%" -q "dependency:get" "-Dartifact=fish.payara.extras:payara-micro:6.2024.10" "-Dtransitive=false"
    if errorlevel 1 exit /b 1
)

echo Iniciando Optica Falcon en http://localhost:8080/ ...
java -jar "%PAYARA_JAR%" --noCluster --port 8080 --deploy "%WAR_FILE%" --contextroot /
