# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# Imagen de la API de Óptica Falcón (multi-stage build)
#   Etapa 1: compila el WAR con Maven (no queda en la imagen final).
#   Etapa 2: Payara Micro (Jakarta EE 9.1) + JDK 17, usuario no root.
# ---------------------------------------------------------------------------
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /build

# Capa de dependencias separada: se reutiliza en caché mientras no cambie el pom.xml
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q package

COPY docker/HealthCheck.java ./health/
RUN javac --release 17 -d ./health ./health/HealthCheck.java

# ---------------------------------------------------------------------------
FROM payara/micro:6.2024.10-jdk17

LABEL org.opencontainers.image.title="optica-falcon-api" \
      org.opencontainers.image.description="API REST Jakarta EE de Óptica Falcón conectada a Supabase" \
      org.opencontainers.image.version="2.0.0"

# La JVM usa como máximo el 70 % de la memoria asignada al contenedor
ENV MEM_MAX_RAM_PERCENTAGE=70.0 \
    TZ=America/Lima

# ROOT.war se despliega en el contexto raíz "/" -> la API queda en /api
COPY --from=build --chown=payara:payara /build/target/ROOT.war /opt/payara/deployments/ROOT.war
COPY --from=build /build/health/HealthCheck.class /opt/payara/health/

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=90s --retries=3 \
    CMD ["java", "-cp", "/opt/payara/health", "HealthCheck", "http://localhost:8080/api/health"]

# --nocluster: cada réplica es independiente (sin estado compartido en Hazelcast)
CMD ["--deploymentDir", "/opt/payara/deployments", "--nocluster"]
