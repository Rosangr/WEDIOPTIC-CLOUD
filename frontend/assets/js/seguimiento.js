/* Seguimiento de pedidos por código y descarga del comprobante. */
(function () {
    "use strict";

    const form = document.getElementById("trackingForm");
    const input = document.getElementById("trackingCode");
    const status = document.getElementById("trackingStatus");
    const result = document.getElementById("trackingResult");
    const patron = /^OF-[A-HJ-NP-Z2-9]{8}$/;
    const orden = ["CREADO", "CONFIRMADO", "ENTREGADO"];
    let pedidoActual = null;

    function estado(texto, tipo) {
        status.textContent = texto;
        status.classList.remove("is-error", "is-success");
        if (tipo) {
            status.classList.add(`is-${tipo}`);
        }
    }

    function pintar(pedido, desdeHistorial) {
        pedidoActual = pedido;
        result.hidden = false;
        document.getElementById("resultCode").textContent = pedido.codigo;
        document.getElementById("resultMeta").textContent =
            `${pedido.nombre_cliente || ""} · ${window.OpticaPedidos.fecha(pedido.creado_en)}`;

        const cancelado = pedido.estado === "CANCELADO";
        const indice = orden.indexOf(pedido.estado);
        document.getElementById("statusSteps").hidden = cancelado;
        document.getElementById("statusCancelled").hidden = !cancelado;
        document.querySelectorAll("#statusSteps li").forEach((li, i) => {
            li.classList.toggle("is-done", i <= indice);
            li.toggleAttribute("aria-current", i === indice);
        });

        const filas = (pedido.items || []).map((item) => {
            const tr = document.createElement("tr");
            const nombre = document.createElement("td");
            nombre.textContent = item.nombre;
            const cantidad = document.createElement("td");
            cantidad.className = "num";
            cantidad.textContent = String(item.cantidad);
            const subtotal = document.createElement("td");
            subtotal.className = "num";
            subtotal.textContent = window.OpticaCart.formatPrice(Number(item.precio_soles) * Number(item.cantidad));
            tr.append(nombre, cantidad, subtotal);
            return tr;
        });
        document.getElementById("resultItems").replaceChildren(...filas);
        document.getElementById("resultPago").textContent = window.OpticaPedidos.describirPago(pedido);
        document.getElementById("resultPago").classList.toggle("is-pending", pedido.estado_pago !== "PAGADO");
        document.getElementById("resultTotal").textContent = window.OpticaCart.formatPrice(Number(pedido.total_soles));
        document.getElementById("resultSource").textContent = desdeHistorial
            ? "Sin conexión con la base de datos: se muestra la copia guardada en este navegador; el estado podría no estar actualizado."
            : `Última actualización: ${window.OpticaPedidos.fecha(pedido.actualizado_en || pedido.creado_en)}`;
    }

    async function buscar(codigo) {
        const limpio = String(codigo || "").trim().toUpperCase();
        input.value = limpio;
        if (!patron.test(limpio)) {
            estado("Ingresa un código válido, por ejemplo OF-7K2MPX9Q.", "error");
            result.hidden = true;
            return;
        }
        history.replaceState(null, "", `?codigo=${encodeURIComponent(limpio)}`);
        estado("Buscando tu pedido...");
        try {
            const pedido = await window.OpticaApi.getPedido(limpio);
            if (!pedido) {
                estado("No encontramos un pedido con ese código. Revisa que esté bien escrito.", "error");
                result.hidden = true;
                return;
            }
            estado("");
            pintar(pedido, false);
        } catch (error) {
            console.error("No se pudo consultar el pedido.", error);
            const local = window.OpticaPedidos.historial().find((p) => p.codigo === limpio);
            if (local) {
                estado("");
                pintar(local, true);
            } else {
                estado("No pudimos consultar el pedido en este momento. Inténtalo en unos minutos.", "error");
                result.hidden = true;
            }
        }
    }

    function pintarHistorial() {
        const lista = window.OpticaPedidos.historial();
        document.getElementById("historyBox").hidden = lista.length === 0;
        document.getElementById("historyList").replaceChildren(...lista.map((p) => {
            const li = document.createElement("li");
            const a = document.createElement("a");
            a.href = `seguimiento.html?codigo=${encodeURIComponent(p.codigo)}`;
            const codigo = document.createElement("strong");
            codigo.textContent = p.codigo;
            const detalle = document.createElement("span");
            detalle.textContent = `${window.OpticaPedidos.fecha(p.creado_en)} · ${window.OpticaCart.formatPrice(Number(p.total_soles))}`;
            a.append(codigo, detalle);
            a.addEventListener("click", (event) => {
                event.preventDefault();
                buscar(p.codigo);
            });
            li.append(a);
            return li;
        }));
    }

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        buscar(input.value);
    });
    document.getElementById("downloadReceipt").addEventListener("click", () => {
        if (pedidoActual) {
            window.OpticaPedidos.descargar(pedidoActual);
        }
    });

    pintarHistorial();
    const inicial = new URLSearchParams(window.location.search).get("codigo");
    if (inicial) {
        buscar(inicial);
    }
})();
