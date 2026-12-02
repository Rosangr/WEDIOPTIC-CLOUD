package com.mycompany.mavenproject1.resources;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Consulta el catálogo activo en Supabase PostgreSQL mediante JDBC. */
@Path("productos")
public class ProductoService {

    private static final Logger LOGGER = LoggerFactory.getLogger(ProductoService.class);
    private static final String PRODUCT_QUERY =
            "SELECT p.id_producto, p.nombre, c.nombre AS categoria, c.segmento AS segmento, "
                    + "COALESCE(p.descripcion, '') AS descripcion, p.precio_soles, p.imagen_object_key "
                    + "FROM public.productos p "
                    + "JOIN public.categorias c ON c.id_categoria = p.id_categoria "
                    + "WHERE p.activo = TRUE";

    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public Response listarProductos() {
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement(
                        PRODUCT_QUERY + " ORDER BY p.id_producto");
                ResultSet rows = statement.executeQuery()) {
            List<ProductoDTO> products = new ArrayList<>();
            while (rows.next()) {
                products.add(toProduct(rows));
            }
            return Response.ok(products).build();
        } catch (SQLException | IllegalStateException exception) {
            return databaseUnavailable(exception);
        }
    }

    @GET
    @Path("{id}")
    @Produces(MediaType.APPLICATION_JSON)
    public Response obtenerPorId(@PathParam("id") Long id) {
        try (Connection connection = openConnection();
                PreparedStatement statement = connection.prepareStatement(
                        PRODUCT_QUERY + " AND p.id_producto = ?")) {
            statement.setLong(1, id);
            try (ResultSet rows = statement.executeQuery()) {
                if (rows.next()) {
                    return Response.ok(toProduct(rows)).build();
                }
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(Collections.singletonMap("error", "Producto no encontrado"))
                        .type(MediaType.APPLICATION_JSON)
                        .build();
            }
        } catch (SQLException | IllegalStateException exception) {
            return databaseUnavailable(exception);
        }
    }

    private static Connection openConnection() throws SQLException {
        String url = requiredEnvironmentVariable("SUPABASE_JDBC_URL");
        String username = requiredEnvironmentVariable("SUPABASE_DB_USER");
        String password = requiredEnvironmentVariable("SUPABASE_DB_PASSWORD");
        return DriverManager.getConnection(url, username, password);
    }

    private static String requiredEnvironmentVariable(String name) {
        String value = System.getenv(name);
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalStateException("Falta configurar la variable " + name);
        }
        return value;
    }

    private static ProductoDTO toProduct(ResultSet row) throws SQLException {
        return new ProductoDTO(
                row.getLong("id_producto"),
                row.getString("nombre"),
                row.getString("categoria"),
                row.getString("segmento"),
                row.getString("descripcion"),
                row.getBigDecimal("precio_soles"),
                imageUrl(row.getString("imagen_object_key")));
    }

    private static String imageUrl(String objectKey) {
        String storageBaseUrl = System.getenv("SUPABASE_STORAGE_PUBLIC_URL");
        if (storageBaseUrl == null || storageBaseUrl.trim().isEmpty()) {
            return objectKey;
        }

        String[] segments = objectKey.split("/");
        for (int index = 0; index < segments.length; index++) {
            segments[index] = URLEncoder.encode(segments[index], StandardCharsets.UTF_8)
                    .replace("+", "%20");
        }
        return storageBaseUrl.replaceAll("/+$", "") + "/" + String.join("/", segments);
    }

    private static Response databaseUnavailable(Exception exception) {
        LOGGER.error("No se pudo consultar el catálogo en Supabase", exception);
        return Response.status(Response.Status.SERVICE_UNAVAILABLE)
                .entity(Collections.singletonMap("error", "Catálogo no disponible. Revisa la conexión a Supabase."))
                .type(MediaType.APPLICATION_JSON)
                .build();
    }

    public static class ProductoDTO {
        private final Long id;
        private final String nombre;
        private final String categoria;
        private final String segmento;
        private final String descripcion;
        private final java.math.BigDecimal precioSoles;
        private final String imagenRuta;

        public ProductoDTO(
                Long id,
                String nombre,
                String categoria,
                String segmento,
                String descripcion,
                java.math.BigDecimal precioSoles,
                String imagenRuta) {
            this.id = id;
            this.nombre = nombre;
            this.categoria = categoria;
            this.segmento = segmento;
            this.descripcion = descripcion;
            this.precioSoles = precioSoles;
            this.imagenRuta = imagenRuta;
        }

        public Long getId() {
            return id;
        }

        public String getNombre() {
            return nombre;
        }

        public String getCategoria() {
            return categoria;
        }

        public String getSegmento() {
            return segmento;
        }

        public String getDescripcion() {
            return descripcion;
        }

        public java.math.BigDecimal getPrecioSoles() {
            return precioSoles;
        }

        public String getImagenRuta() {
            return imagenRuta;
        }
    }
}
