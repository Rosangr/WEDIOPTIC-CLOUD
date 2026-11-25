package com.mycompany.mavenproject1.resources;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Recurso REST base para la consulta del catálogo de productos de Óptica Falcón.
 * Expone los artículos iniciales del módulo web bajo /resources/productos.
 */
@Path("productos")
public class ProductoService {

    private static final Logger LOGGER = LoggerFactory.getLogger("ProductoService");

    private static final List<ProductoDTO> CATALOGO_BASE = Arrays.asList(
            new ProductoDTO(1L, "Limpiador NewEyes", "Accesorios", "Nuevo limpiador de gafas NewEyes de 350 ml", new BigDecimal("40.00"), "imgproductos/multimax.jpeg"),
            new ProductoDTO(2L, "Gafas sol-NewVision", "Lentes de sol", "Lo nuevo de la colección NewVision verano-2024", new BigDecimal("120.00"), "imgproductos/sol.jpeg"),
            new ProductoDTO(3L, "Lente de contacto estético", "Lentes de contacto", "Lente de contacto color marrón", new BigDecimal("90.00"), "imgproductos/airoptix.jpg"),
            new ProductoDTO(4L, "Producto 1 - Lentes de lectura", "Lentes de lectura", "Montura clásica para lectura diaria", new BigDecimal("50.00"), "imgproductos/imagen1.png"),
            new ProductoDTO(5L, "Producto 2 - Lentes de sol", "Lentes de sol", "Protección UV400 para uso urbano", new BigDecimal("60.00"), "imgproductos/imagen2.jpeg"),
            new ProductoDTO(6L, "Producto 3 - Lentes de lectura", "Lentes de lectura", "Armazón ligero ergonómico", new BigDecimal("85.00"), "imgproductos/imagen3.jpeg"),
            new ProductoDTO(7L, "Producto 4 - Lentes de descanso", "Lentes de descanso", "Filtro de luz azul para pantallas", new BigDecimal("45.00"), "imgproductos/imagen4.png")
    );

    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public Response listarProductos() {
        LOGGER.debug("Consultando catálogo base de productos ({} registros)", CATALOGO_BASE.size());
        return Response.ok(CATALOGO_BASE).build();
    }

    @GET
    @Path("{id}")
    @Produces(MediaType.APPLICATION_JSON)
    public Response obtenerPorId(@PathParam("id") Long id) {
        LOGGER.debug("Buscando producto con id={}", id);
        return CATALOGO_BASE.stream()
                .filter(p -> p.getId().equals(id))
                .findFirst()
                .map(producto -> Response.ok(producto).build())
                .orElseGet(() -> {
                    LOGGER.info("Producto no encontrado para id={}", id);
                    return Response.status(Response.Status.NOT_FOUND)
                            .entity("{\"error\":\"Producto no encontrado\"}")
                            .build();
                });
    }

    public static class ProductoDTO {
        private final Long id;
        private final String nombre;
        private final String categoria;
        private final String descripcion;
        private final BigDecimal precioSoles;
        private final String imagenRuta;

        public ProductoDTO(Long id, String nombre, String categoria, String descripcion, BigDecimal precioSoles, String imagenRuta) {
            this.id = id;
            this.nombre = nombre;
            this.categoria = categoria;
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

        public String getDescripcion() {
            return descripcion;
        }

        public BigDecimal getPrecioSoles() {
            return precioSoles;
        }

        public String getImagenRuta() {
            return imagenRuta;
        }
    }
}
