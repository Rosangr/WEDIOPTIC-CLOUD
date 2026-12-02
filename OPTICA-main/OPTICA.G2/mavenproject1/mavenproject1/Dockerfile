
# Etapa 1: Construcción de la aplicación
FROM maven:3.9.9-eclipse-temurin-11 AS build

WORKDIR /app

COPY pom.xml .
COPY src ./src

RUN mvn -B -DskipTests package

# Etapa 2: Ejecución con Payara Micro
FROM payara/micro:6.2024.10

COPY --from=build /app/target/mavenproject1-1.0-SNAPSHOT.war $DEPLOY_DIR/

EXPOSE 8080
