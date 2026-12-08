import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Sonda de salud para HEALTHCHECK de Docker. La imagen de Payara Micro no incluye curl,
 * así que se usa una clase Java mínima: termina con código 0 si la API responde 200.
 */
public final class HealthCheck {

    private HealthCheck() {
    }

    public static void main(String[] args) {
        String url = args.length > 0 ? args[0] : "http://localhost:8080/api/health";
        try {
            HttpURLConnection conexion = (HttpURLConnection) new URL(url).openConnection();
            conexion.setConnectTimeout(2000);
            conexion.setReadTimeout(3000);
            int status = conexion.getResponseCode();
            System.exit(status == 200 ? 0 : 1);
        } catch (Exception e) {
            System.exit(1);
        }
    }
}
