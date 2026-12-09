/* Renderizado de tarjetas de producto, usado por el inicio y el catálogo. */
(function () {
    "use strict";

    const etiquetasFuente = {
        api: "Datos en vivo · API + Supabase",
        supabase: "Datos en vivo · Supabase",
        respaldo: "Modo respaldo · catálogo sin conexión"
    };

    function imagenReal(product) {
        const imagenAsignada = String(product.imagen_url || "").trim();
        if (/^https?:\/\/.+\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(imagenAsignada)) {
            return imagenAsignada;
        }
        return "";
    }

    function descripcionReal(product) {
        const categoria = String(product.categoria || "").toLowerCase();
        const segmento = String(product.segmento || "UNISEX").toUpperCase();
        const nombre = String(product.nombre || "").toLowerCase();

        if (categoria.includes("contacto") || nombre.includes("contacto")) {
            return "Lentes de contacto cómodos y fáciles de adaptar a tu rutina visual.";
        }
        if (categoria.includes("limpieza") || nombre.includes("limpiador") ||
            nombre.includes("spray") || nombre.includes("toallita") || nombre.includes("solucion")) {
            return "Producto práctico para limpiar y cuidar tus lentes de forma segura.";
        }
        if (categoria.includes("sol") || nombre.includes("gafas")) {
            return "Gafas solares con protección UV400 y un diseño cómodo para uso exterior.";
        }
        if (categoria.includes("descanso") || nombre.includes("descanso") || nombre.includes("filtro azul")) {
            return "Montura cómoda con protección contra la luz azul de las pantallas.";
        }
        if (segmento === "MUJER") {
            return "Montura elegante y ligera con diseño femenino, ideal para darle personalidad a tu mirada.";
        }
        if (segmento === "KIDS") {
            return "Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.";
        }
        return "Diseño versátil, ligero y cómodo para el uso diario.";
    }

    function crearTarjeta(product, onError) {
        const card = document.createElement("article");
        card.className = "product-card";

        const thumb = document.createElement("div");
        thumb.className = "product-thumb";
        const tag = document.createElement("span");
        tag.className = "product-tag";
        tag.textContent = product.categoria || "Óptica";
        const imageUrl = window.OpticaCart.urlImagen(imagenReal(product));
        thumb.append(tag);
        if (imageUrl) {
            const image = document.createElement("img");
            image.src = imageUrl;
            image.alt = product.nombre;
            image.loading = "lazy";
            thumb.append(image);
        } else {
            thumb.classList.add("is-empty");
        }

        const body = document.createElement("div");
        body.className = "product-body";
        const title = document.createElement("h3");
        title.textContent = product.nombre;
        const description = document.createElement("p");
        description.textContent = descripcionReal(product);
        const stock = document.createElement("span");
        stock.className = "product-stock";
        const unidades = Number(product.stock);
        stock.textContent = Number.isFinite(unidades)
            ? (unidades > 0 ? `${unidades} unidades disponibles` : "Agotado temporalmente")
            : "";

        const footer = document.createElement("div");
        footer.className = "product-footer";
        const price = document.createElement("span");
        price.className = "product-price";
        price.textContent = window.OpticaCart.formatPrice(Number(product.precio_soles));
        const add = document.createElement("button");
        add.type = "button";
        add.className = "btn-add";
        add.textContent = "+ Carrito";
        add.disabled = Number.isFinite(unidades) && unidades <= 0;
        add.addEventListener("click", () => {
            try {
                window.OpticaCart.add(product);
                add.textContent = "✓ Añadido";
                setTimeout(() => { add.textContent = "+ Carrito"; }, 1200);
            } catch (error) {
                console.error("No se pudo añadir el producto al carrito.", error);
                if (onError) {
                    onError(error);
                }
            }
        });
        footer.append(price, add);
        body.append(title, description, stock, footer);
        card.append(thumb, body);
        return card;
    }

    function esqueletos(grid, cantidad) {
        grid.replaceChildren(...Array.from({ length: cantidad }, () => {
            const div = document.createElement("div");
            div.className = "skeleton";
            div.setAttribute("aria-hidden", "true");
            return div;
        }));
    }

    function pintarFuente(elemento, resultado) {
        if (!elemento) {
            return;
        }
        elemento.hidden = false;
        elemento.textContent = etiquetasFuente[resultado.fuente] || resultado.fuente;
        elemento.classList.toggle("is-fallback", resultado.fuente === "respaldo");
        elemento.title = resultado.detalle ? `Origen: ${resultado.detalle}` : "";
    }

    window.OpticaProductos = { crearTarjeta, esqueletos, pintarFuente };
})();
