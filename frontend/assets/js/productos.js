/* Renderizado de tarjetas de producto, usado por el inicio y el catálogo. */
(function () {
    "use strict";

    const etiquetasFuente = {
        api: "Datos en vivo · API + Supabase",
        supabase: "Datos en vivo · Supabase",
        respaldo: "Modo respaldo · catálogo sin conexión"
    };

    function crearTarjeta(product, onError) {
        const card = document.createElement("article");
        card.className = "product-card";

        const thumb = document.createElement("div");
        thumb.className = "product-thumb";
        const tag = document.createElement("span");
        tag.className = "product-tag";
        tag.textContent = product.categoria || "Óptica";
        const image = document.createElement("img");
        image.src = window.OpticaCart.urlImagen(product.imagen_url);
        image.alt = product.nombre;
        image.loading = "lazy";
        thumb.append(tag, image);

        const body = document.createElement("div");
        body.className = "product-body";
        const title = document.createElement("h3");
        title.textContent = product.nombre;
        const description = document.createElement("p");
        description.textContent = product.descripcion || "";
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
