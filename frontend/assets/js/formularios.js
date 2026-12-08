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
        pedidos: "¡Pedido registrado! Te contactaremos para confirmar stock, pago y entrega."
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
            }

            boton.disabled = true;
            boton.textContent = "Enviando...";
            pintarEstado(estado, "Enviando tu solicitud...", null);
            try {
                const resultado = await window.OpticaApi.enviar(tipo, datos);
                const codigo = resultado.id ? ` Código de seguimiento: #${resultado.id}.` : "";
                pintarEstado(estado, mensajesExito[tipo] + codigo, "success");
                form.reset();
                if (tipo === "pedidos") {
                    window.OpticaCart.clear();
                }
                form.dispatchEvent(new CustomEvent("enviado", { detail: resultado }));
            } catch (error) {
                console.error(`No se pudo registrar la solicitud (${tipo}).`, error);
                const detalle = error.status && error.status < 500 ? ` Detalle: ${error.message}` : "";
                pintarEstado(estado, `No pudimos registrar tu solicitud. Inténtalo de nuevo en unos minutos.${detalle}`, "error");
            } finally {
                boton.disabled = false;
                boton.textContent = textoBoton;
            }
        });
    });
})();
