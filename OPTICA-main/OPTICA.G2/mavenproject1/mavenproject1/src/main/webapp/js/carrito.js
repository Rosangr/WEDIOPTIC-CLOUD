/* Carrito de sesión compartido por las páginas de inicio y catálogo. */
(function () {
    "use strict";

    const storageKey = "optica-falcon-cart";
    const appRoot = new URL("../", document.currentScript.src);
    const cart = {
        items: [],
        error: null
    };

    function isCartItem(item) {
        return item
            && typeof item.id === "string"
            && item.id.length > 0
            && typeof item.nombre === "string"
            && Number.isFinite(Number(item.precioSoles))
            && Number(item.precioSoles) >= 0
            && Number.isInteger(Number(item.cantidad))
            && Number(item.cantidad) > 0;
    }

    function readCart() {
        const saved = window.localStorage.getItem(storageKey);
        if (saved === null) {
            return [];
        }

        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed) || !parsed.every(isCartItem)) {
            throw new Error("Los datos guardados del carrito no tienen un formato válido.");
        }
        return parsed;
    }

    function formatPrice(value) {
        return new Intl.NumberFormat("es-PE", {
            style: "currency",
            currency: "PEN"
        }).format(value);
    }

    function safeImageUrl(value) {
        if (typeof value !== "string") {
            return "";
        }
        if (value.startsWith("/")) {
            return value;
        }
        if (!value.includes(":")) {
            return new URL(value, appRoot).href;
        }
        return /^https?:\/\//i.test(value) ? value : "";
    }

    function saveCart(nextItems) {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(nextItems));
            cart.items = nextItems;
            cart.error = null;
        } catch (error) {
            cart.error = error;
            console.error("No se pudo guardar el carrito en este navegador.", error);
            throw error;
        }
        render();
    }

    function updateBadge() {
        const count = cart.items.reduce((total, item) => total + Number(item.cantidad), 0);
        document.querySelectorAll("[data-cart-count]").forEach((badge) => {
            badge.textContent = String(count);
        });
    }

    function render() {
        updateBadge();
        const container = document.getElementById("cartLines");
        const emptyMessage = document.getElementById("cartEmpty");
        const errorMessage = document.getElementById("cartError");
        const totalElement = document.getElementById("cartTotal");
        if (!container) {
            return;
        }

        container.replaceChildren();
        if (errorMessage) {
            errorMessage.hidden = !cart.error;
            errorMessage.textContent = cart.error
                ? "No se pudo leer o guardar el carrito. Revisa el almacenamiento del navegador."
                : "";
        }
        if (emptyMessage) {
            emptyMessage.hidden = cart.items.length > 0 || Boolean(cart.error);
        }

        let total = 0;
        cart.items.forEach((item) => {
            const line = document.createElement("article");
            line.className = "cart-line";

            const image = document.createElement("img");
            image.src = safeImageUrl(item.imagenRuta);
            image.alt = "";

            const info = document.createElement("div");
            info.className = "cart-line-info";
            const name = document.createElement("strong");
            name.textContent = item.nombre;
            const price = document.createElement("span");
            price.textContent = formatPrice(Number(item.precioSoles) * Number(item.cantidad));

            const controls = document.createElement("div");
            controls.className = "cart-line-controls";
            const quantity = document.createElement("span");
            quantity.textContent = String(item.cantidad);
            quantity.setAttribute("aria-label", `Cantidad: ${item.cantidad}`);
            controls.append(
                actionButton("−", "decrease", item.id, `Disminuir cantidad de ${item.nombre}`),
                quantity,
                actionButton("+", "increase", item.id, `Aumentar cantidad de ${item.nombre}`),
                actionButton("Quitar", "remove", item.id, `Quitar ${item.nombre} del carrito`, "cart-remove")
            );
            info.append(name, price, controls);
            line.append(image, info);
            container.append(line);
            total += Number(item.precioSoles) * Number(item.cantidad);
        });

        if (totalElement) {
            totalElement.textContent = formatPrice(total);
        }
    }

    function actionButton(label, action, id, ariaLabel, className) {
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

    function add(product) {
        const id = String(product.id == null ? "" : product.id);
        const nombre = String(product.nombre || "").trim();
        const precioSoles = Number(product.precioSoles);
        if (!id || !nombre || !Number.isFinite(precioSoles) || precioSoles < 0) {
            throw new Error("El producto no tiene datos válidos para añadir al carrito.");
        }

        const existing = cart.items.find((item) => item.id === id);
        const nextItems = existing
            ? cart.items.map((item) => item.id === id
                ? Object.assign({}, item, { cantidad: Number(item.cantidad) + 1 })
                : item)
            : cart.items.concat([{
                id,
                nombre,
                categoria: String(product.categoria || ""),
                precioSoles,
                imagenRuta: safeImageUrl(product.imagenRuta),
                cantidad: 1
            }]);
        saveCart(nextItems);
    }

    function changeQuantity(id, amount) {
        const nextItems = cart.items
            .map((item) => item.id === id
                ? Object.assign({}, item, { cantidad: Number(item.cantidad) + amount })
                : item)
            .filter((item) => Number(item.cantidad) > 0);
        saveCart(nextItems);
    }

    function remove(id) {
        saveCart(cart.items.filter((item) => item.id !== id));
    }

    function clear() {
        saveCart([]);
    }

    function setDrawerOpen(open) {
        const drawer = document.getElementById("cartDrawer");
        const backdrop = document.getElementById("cartBackdrop");
        const toggle = document.getElementById("cartToggle");
        if (!drawer || !backdrop) {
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

    function handleAction(event) {
        const button = event.target instanceof Element
            ? event.target.closest("[data-cart-action]")
            : null;
        if (!button) {
            return;
        }

        try {
            const id = button.dataset.productId;
            switch (button.dataset.cartAction) {
                case "increase":
                    changeQuantity(id, 1);
                    break;
                case "decrease":
                    changeQuantity(id, -1);
                    break;
                case "remove":
                    remove(id);
                    break;
                case "clear":
                    clear();
                    break;
                default:
                    return;
            }
        } catch (error) {
            console.error("No se pudo actualizar el carrito.", error);
            cart.error = error;
            render();
        }
    }

    try {
        cart.items = readCart();
    } catch (error) {
        cart.error = error;
        console.error("No se pudo leer el carrito guardado.", error);
    }

    window.OpticaCart = {
        add,
        formatPrice,
        setDrawerOpen,
        showError(error) {
            cart.error = error;
            render();
            setDrawerOpen(true);
        }
    };

    document.addEventListener("DOMContentLoaded", function () {
        render();
        const toggle = document.getElementById("cartToggle");
        const drawer = document.getElementById("cartDrawer");
        const backdrop = document.getElementById("cartBackdrop");
        const lines = document.getElementById("cartLines");
        const close = document.querySelector(".cart-close");

        if (toggle) {
            toggle.addEventListener("click", () => setDrawerOpen(true));
        }
        if (close) {
            close.addEventListener("click", () => setDrawerOpen(false));
        }
        if (backdrop) {
            backdrop.addEventListener("click", () => setDrawerOpen(false));
        }
        if (lines) {
            lines.addEventListener("click", handleAction);
        }
        document.querySelectorAll("[data-cart-action='clear']").forEach((button) => {
            button.addEventListener("click", handleAction);
        });
        document.addEventListener("keydown", (event) => {
            if (!drawer || !drawer.classList.contains("is-open")) {
                return;
            }
            if (event.key === "Escape") {
                setDrawerOpen(false);
                return;
            }
            if (event.key === "Tab") {
                const focusable = Array.from(drawer.querySelectorAll(
                    "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
                ));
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
    });
})();
