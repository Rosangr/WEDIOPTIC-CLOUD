/* Resumen del carrito en la página de pedido. */
(function () {
    "use strict";

    const resumen = document.getElementById("orderSummary");

    function pintar() {
        const items = window.OpticaCart.items();
        if (items.length === 0) {
            const vacio = document.createElement("p");
            vacio.textContent = "Tu carrito está vacío. Agrega productos desde el catálogo.";
            resumen.replaceChildren(vacio);
            return;
        }
        const lineas = items.map((item) => {
            const fila = document.createElement("div");
            fila.className = "order-line";
            const nombre = document.createElement("span");
            nombre.textContent = `${item.cantidad} × ${item.nombre}`;
            const precio = document.createElement("strong");
            precio.textContent = window.OpticaCart.formatPrice(item.precio_soles * item.cantidad);
            fila.append(nombre, precio);
            return fila;
        });
        const total = document.createElement("div");
        total.className = "order-total";
        total.innerHTML = "<span>Total estimado</span>";
        const monto = document.createElement("span");
        monto.textContent = window.OpticaCart.formatPrice(window.OpticaCart.total());
        total.append(monto);
        resumen.replaceChildren(...lineas, total);
    }

    window.OpticaCart.onChange(pintar);
    pintar();
})();
