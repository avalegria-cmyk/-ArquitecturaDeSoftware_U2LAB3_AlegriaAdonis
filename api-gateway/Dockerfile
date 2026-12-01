FROM eclipse-temurin:17-jre
WORKDIR /app
COPY target/*.jar app.jar
# Usuario sin privilegios
USER 1000:1000
EXPOSE 3000
ENTRYPOINT ["java", "-jar", "app.jar"]
