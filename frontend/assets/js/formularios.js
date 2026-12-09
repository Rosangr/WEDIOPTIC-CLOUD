/*
 * Envío genérico de formularios a Supabase (vía API o directo).
 * Cada <form data-tipo="citas|reparaciones|pedidos"> usa como "name" de sus
 * campos los mismos nombres de columna de la tabla en Supabase.
 */
(function () {
    "use strict";

    const mensajesExito = {
        citas: "¡Listo! Registramos tu solicitud de examen visual. Te contactaremos para confirmar la hora.",
        reparaciones: "¡Listo! Registramos tu solicitud de reparación. Te contactaremos para coordinar la revisión.",
        pedidos: "¡Pedido registrado! Te contactaremos para confirmar stock, pago y entrega.",
        soporte: "¡Mensaje enviado! Te responderemos a tu correo en menos de 24 horas."
    };

    function hoyISO(diasExtra) {
        const fecha = new Date();
        fecha.setDate(fecha.getDate() + (diasExtra || 0));
        fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());
        return fecha.toISOString().slice(0, 10);
    }

    function datosDelFormulario(form) {
        const datos = {};
        new FormData(form).forEach((valor, clave) => {
            const limpio = String(valor).trim();
            if (limpio !== "") {
                datos[clave] = limpio;
            }
        });
        return datos;
    }

    function pintarEstado(elemento, texto, tipo) {
        elemento.textContent = texto;
        elemento.classList.remove("is-error", "is-success", "is-warning");
        if (tipo) {
            elemento.classList.add(`is-${tipo}`);
        }
    }

    /** Muestra el código, abre el seguimiento en otra pestaña y ofrece descargar el comprobante. */
    function mostrarPedidoRegistrado(form, pedido) {
        const url = `seguimiento.html?codigo=${encodeURIComponent(pedido.codigo)}`;
        const caja = document.getElementById("pedidoRegistrado");
        if (caja) {
            caja.hidden = false;
            document.getElementById("pedidoCodigo").textContent = pedido.codigo;
            const pagado = pedido.estado_pago === "PAGADO";
            document.getElementById("pedidoEtiqueta").textContent = pagado ? "Pago exitoso" : "Pedido registrado";
            document.getElementById("pedidoTitulo").textContent = pagado
                ? `¡Pago exitoso! Gracias por tu compra`
                : "¡Pedido registrado! Gracias por tu compra";
            document.getElementById("pedidoPago").textContent = window.OpticaPedidos.describirPago(pedido);
            document.getElementById("pedidoSeguimiento").href = url;
            document.getElementById("pedidoComprobante").onclick = () => window.OpticaPedidos.descargar(pedido);
            form.hidden = true;
            caja.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        window.open(url, "_blank", "noopener");
    }

    document.querySelectorAll("input[type='date'][data-min-hoy]").forEach((input) => {
        input.min = hoyISO(Number(input.dataset.minHoy) || 0);
        input.max = hoyISO(180);
    });

    document.querySelectorAll("form[data-tipo]").forEach((form) => {
        const tipo = form.dataset.tipo;
        const estado = form.querySelector(".form-status");
        const boton = form.querySelector("button[type='submit']");
        const textoBoton = boton.textContent;

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (!form.reportValidity()) {
                pintarEstado(estado, "Revisa los campos marcados.", "error");
                return;
            }

            const datos = datosDelFormulario(form);
            if (datos.codigo_pedido) {
                datos.codigo_pedido = datos.codigo_pedido.toUpperCase();
            }
            if (tipo === "pedidos") {
                const items = window.OpticaCart.items();
                if (items.length === 0) {
                    pintarEstado(estado, "Tu carrito está vacío. Agrega productos desde el catálogo.", "error");
                    return;
                }
                datos.items = items.map((i) => ({
                    id: i.id,
                    nombre: i.nombre,
                    cantidad: i.cantidad,
                    precio_soles: Number(i.precio_soles)
                }));
                datos.total_soles = Number(window.OpticaCart.total().toFixed(2));
                datos.codigo_seguimiento = window.OpticaPedidos.generarCodigo();

                const pago = window.OpticaPago.validar();
                if (!pago.ok) {
                    pintarEstado(estado, pago.mensaje, "error");
                    return;
                }
                Object.assign(datos, pago.datos);
                if (datos.pago_detalle == null) {
                    delete datos.pago_detalle;
                }
            }

            boton.disabled = true;
            boton.textContent = "Enviando...";
            pintarEstado(estado, "Enviando tu solicitud...", null);
            try {
                if (tipo === "pedidos") {
                    boton.textContent = "Procesando pago...";
                    pintarEstado(estado, datos.metodo_pago === "EFECTIVO" ? "Registrando tu pedido..."
                        : datos.metodo_pago === "YAPE" ? `Cobrando ${window.OpticaCart.formatPrice(datos.total_soles)} de tu Yape...`
                        : "Procesando tu pago, no cierres esta página...", null);
                    await window.OpticaPago.procesar(datos);
                }
                const resultado = await window.OpticaApi.enviar(tipo, datos);
                pintarEstado(estado, mensajesExito[tipo], "success");
                form.reset();
                if (tipo === "pedidos") {
                    const pedido = {
                        codigo: datos.codigo_seguimiento,
                        estado: "CREADO",
                        nombre_cliente: datos.nombre_cliente,
                        items: datos.items,
                        total_soles: resultado.total_soles != null ? Number(resultado.total_soles) : datos.total_soles,
                        notas: datos.notas || null,
                        metodo_pago: datos.metodo_pago,
                        pago_detalle: datos.pago_detalle || null,
                        estado_pago: datos.estado_pago,
                        creado_en: new Date().toISOString()
                    };
                    window.OpticaPedidos.guardarEnHistorial(pedido);
                    window.OpticaCart.clear();
                    window.OpticaPago.limpiar();
                    mostrarPedidoRegistrado(form, pedido);
                }
                form.dispatchEvent(new CustomEvent("enviado", { detail: resultado }));
            } catch (error) {
                console.error(`No se pudo registrar la solicitud (${tipo}).`, error);
                const detalle = error.status && error.status < 500 ? ` Detalle: ${error.message}` : "";
                pintarEstado(estado, `No pudimos registrar tu solicitud. Inténtalo de nuevo en unos minutos.${detalle}`, "error");
            } finally {
                boton.disabled = false;
                boton.textContent = textoBoton;
                if (tipo === "pedidos" && window.OpticaPago) {
                    window.OpticaPago.actualizarBoton();
                }
            }
        });
    });
})();
