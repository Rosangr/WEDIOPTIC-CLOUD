/* Carrito persistente (localStorage) compartido por todas las páginas. */
(function () {
    "use strict";

    const storageKey = "optica-falcon-cart-v3";
    const siteRoot = new URL("../../", document.currentScript.src);
    const state = { items: [], error: null };
    const listeners = [];

    function esItemValido(item) {
        return item
            && typeof item.id === "string" && item.id.length > 0
            && typeof item.nombre === "string"
            && Number.isFinite(Number(item.precio_soles)) && Number(item.precio_soles) >= 0
            && Number.isInteger(Number(item.cantidad)) && Number(item.cantidad) > 0;
    }

    function leer() {
        const saved = window.localStorage.getItem(storageKey);
        if (saved === null) {
            return [];
        }
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed) || !parsed.every(esItemValido)) {
            throw new Error("Los datos guardados del carrito no tienen un formato válido.");
        }
        return parsed;
    }

    function formatPrice(value) {
        return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(value);
    }

    function urlImagen(value) {
        if (typeof value !== "string" || value === "") {
            return "";
        }
        if (/^https?:\/\//i.test(value)) {
            return value;
        }
        if (/^assets\/img\/productos\//i.test(value)) {
            return "";
        }
        if (value.includes(":")) {
            return "";
        }
        return new URL(value, siteRoot).href;
    }

    function guardar(items) {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(items));
            state.items = items;
            state.error = null;
        } catch (error) {
            state.error = error;
            console.error("No se pudo guardar el carrito en este navegador.", error);
        }
        render();
        listeners.forEach((fn) => fn(state.items));
    }

    function total() {
        return state.items.reduce((sum, item) => sum + Number(item.precio_soles) * Number(item.cantidad), 0);
    }

    function cantidadTotal() {
        return state.items.reduce((sum, item) => sum + Number(item.cantidad), 0);
    }

    function boton(label, action, id, ariaLabel, className) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.cartAction = action;
        button.dataset.productId = id;
        button.setAttribute("aria-label", ariaLabel);
        button.textContent = label;
        if (className) {
            button.className = className;
        }
        return button;
    }

    function render() {
        document.querySelectorAll("[data-cart-count]").forEach((badge) => {
            badge.textContent = String(cantidadTotal());
        });
        const container = document.getElementById("cartLines");
        if (!container) {
            return;
        }
        const empty = document.getElementById("cartEmpty");
        const errorBox = document.getElementById("cartError");
        const totalBox = document.getElementById("cartTotal");
        const checkout = document.getElementById("cartCheckout");

        container.replaceChildren();
        errorBox.hidden = !state.error;
        errorBox.textContent = state.error ? "No se pudo leer o guardar el carrito. Revisa el almacenamiento del navegador." : "";
        empty.hidden = state.items.length > 0 || Boolean(state.error);
        if (checkout) {
            checkout.classList.toggle("is-disabled", state.items.length === 0);
            checkout.setAttribute("aria-disabled", String(state.items.length === 0));
        }

        state.items.forEach((item) => {
            const line = document.createElement("article");
            line.className = "cart-line";
            const imageUrl = urlImagen(item.imagen_url);
            if (imageUrl) {
                const img = document.createElement("img");
                img.src = imageUrl;
                img.alt = "";
                line.append(img);
            }
            const info = document.createElement("div");
            info.className = "cart-line-info";
            const name = document.createElement("strong");
            name.textContent = item.nombre;
            const price = document.createElement("span");
            price.textContent = formatPrice(Number(item.precio_soles) * Number(item.cantidad));
            const controls = document.createElement("div");
            controls.className = "cart-line-controls";
            const qty = document.createElement("span");
            qty.textContent = String(item.cantidad);
            qty.setAttribute("aria-label", `Cantidad: ${item.cantidad}`);
            controls.append(
                boton("−", "decrease", item.id, `Disminuir cantidad de ${item.nombre}`),
                qty,
                boton("+", "increase", item.id, `Aumentar cantidad de ${item.nombre}`),
                boton("Quitar", "remove", item.id, `Quitar ${item.nombre} del carrito`, "cart-remove")
            );
            info.append(name, price, controls);
            line.append(img, info);
            container.append(line);
        });
        totalBox.textContent = formatPrice(total());
    }

    function add(product) {
        const id = String(product.id == null ? "" : product.id);
        const nombre = String(product.nombre || "").trim();
        const precio = Number(product.precio_soles);
        if (!id || !nombre || !Number.isFinite(precio) || precio < 0) {
            throw new Error("El producto no tiene datos válidos para añadir al carrito.");
        }
        const existing = state.items.find((item) => item.id === id);
        const items = existing
            ? state.items.map((item) => item.id === id ? Object.assign({}, item, { cantidad: item.cantidad + 1 }) : item)
            : state.items.concat([{ id, nombre, precio_soles: precio, imagen_url: product.imagen_url || "", cantidad: 1 }]);
        guardar(items);
    }

    function cambiarCantidad(id, delta) {
        guardar(state.items
            .map((item) => item.id === id ? Object.assign({}, item, { cantidad: item.cantidad + delta }) : item)
            .filter((item) => item.cantidad > 0));
    }

    function setDrawerOpen(open) {
        const drawer = document.getElementById("cartDrawer");
        const backdrop = document.getElementById("cartBackdrop");
        const toggle = document.getElementById("cartToggle");
        if (!drawer) {
            return;
        }
        drawer.classList.toggle("is-open", open);
        drawer.setAttribute("aria-hidden", String(!open));
        drawer.inert = !open;
        backdrop.hidden = !open;
        if (toggle) {
            toggle.setAttribute("aria-expanded", String(open));
        }
        if (open) {
            drawer.querySelector(".cart-close").focus();
        } else if (toggle) {
            toggle.focus();
        }
    }

    function onAction(event) {
        const button = event.target instanceof Element ? event.target.closest("[data-cart-action]") : null;
        if (!button) {
            return;
        }
        const id = button.dataset.productId;
        switch (button.dataset.cartAction) {
            case "increase": cambiarCantidad(id, 1); break;
            case "decrease": cambiarCantidad(id, -1); break;
            case "remove": guardar(state.items.filter((item) => item.id !== id)); break;
            case "clear": guardar([]); break;
            default: break;
        }
    }

    /** Conecta los eventos del cajón del carrito; lo llama layout.js tras insertar el HTML. */
    function bind() {
        const drawer = document.getElementById("cartDrawer");
        document.getElementById("cartToggle").addEventListener("click", () => setDrawerOpen(true));
        drawer.querySelector(".cart-close").addEventListener("click", () => setDrawerOpen(false));
        document.getElementById("cartBackdrop").addEventListener("click", () => setDrawerOpen(false));
        drawer.addEventListener("click", onAction);
        document.getElementById("cartCheckout").addEventListener("click", (event) => {
            if (state.items.length === 0) {
                event.preventDefault();
            }
        });
        document.addEventListener("keydown", (event) => {
            if (!drawer.classList.contains("is-open")) {
                return;
            }
            if (event.key === "Escape") {
                setDrawerOpen(false);
            } else if (event.key === "Tab") {
                const focusable = Array.from(drawer.querySelectorAll("a[href], button:not([disabled])"));
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
        render();
    }

    try {
        state.items = leer();
    } catch (error) {
        state.error = error;
        console.error("No se pudo leer el carrito guardado.", error);
    }

    window.OpticaCart = {
        add,
        bind,
        clear: () => guardar([]),
        items: () => state.items.slice(),
        total,
        formatPrice,
        urlImagen,
        setDrawerOpen,
        onChange: (fn) => listeners.push(fn)
    };
})();
