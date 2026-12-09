/* Catálogo: filtros por línea (segmento), búsqueda y categoría. */
(function () {
    "use strict";

    const grid = document.getElementById("productGrid");
    const status = document.getElementById("catalogStatus");
    const fuente = document.getElementById("dataSource");
    const search = document.getElementById("productSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const params = new URLSearchParams(window.location.search);

    const lineas = { HOMBRE: "Hombres", MUJER: "Mujeres", KIDS: "Niños", TODOS: "Todos los productos" };
    const categoriaInicial = params.get("categoria") || "";
    // Sin línea elegida: Catálogo general (UNISEX). Con ?categoria= sin línea: se busca en todas las líneas.
    const segmento = Object.prototype.hasOwnProperty.call(lineas, params.get("segmento"))
        ? params.get("segmento")
        : (categoriaInicial ? "TODOS" : "");
    let productos = [];

    document.querySelectorAll(".segment-chips a").forEach((chip) => {
        if (chip.dataset.segmento === segmento) {
            chip.setAttribute("aria-current", "page");
        }
    });

    const textos = {
        "": ["Catálogo general", "Limpiadores, lentes de contacto, monturas unisex y accesorios."],
        HOMBRE: ["Colección Hombres", "Monturas, gafas de sol, lentes de contacto y cuidado para él."],
        MUJER: ["Colección Mujeres", "Monturas, gafas de sol, lentes de contacto y cuidado para ella."],
        KIDS: ["Colección Niños", "Lentes resistentes, flexibles y divertidos para los más pequeños."],
        TODOS: ["Todos los productos", "Las cuatro líneas de Óptica Falcón en un solo lugar."]
    };
    if (categoriaInicial && !params.get("segmento")) {
        textos.TODOS = [categoriaInicial, "Productos de esta categoría en todas nuestras líneas."];
    }
    document.getElementById("catalogTitle").textContent = textos[segmento][0];
    document.getElementById("catalogDescription").textContent = textos[segmento][1];
    document.title = `${textos[segmento][0]} | Óptica Falcón`;

    function render() {
        const query = search.value.trim().toLocaleLowerCase("es");
        const categoria = categoryFilter.value;
        const visibles = productos.filter((p) => {
            const texto = `${p.nombre} ${p.descripcion || ""}`.toLocaleLowerCase("es");
            const seg = String(p.segmento || "UNISEX").toUpperCase();
            const enLinea = segmento === "TODOS" || seg === (segmento || "UNISEX");
            return enLinea
                && texto.includes(query)
                && (!categoria || p.categoria === categoria);
        });

        if (visibles.length === 0) {
            const vacio = document.createElement("p");
            vacio.className = "catalog-message";
            vacio.textContent = productos.length
                ? "No se encontraron productos con esos filtros."
                : "No hay productos activos para mostrar.";
            grid.replaceChildren(vacio);
        } else {
            grid.replaceChildren(...visibles.map((p) => window.OpticaProductos.crearTarjeta(p, (error) => {
                status.textContent = "No se pudo guardar el carrito en este navegador.";
                console.error(error);
            })));
        }
        const total = productos.filter((p) => segmento === "TODOS" || String(p.segmento || "UNISEX").toUpperCase() === (segmento || "UNISEX")).length;
        status.textContent = `${visibles.length} de ${total} productos`;
    }

    function cargar() {
        status.textContent = "Consultando productos...";
        window.OpticaProductos.esqueletos(grid, 8);
        window.OpticaApi.getProductos()
            .then((resultado) => {
                productos = resultado.items;
                window.OpticaProductos.pintarFuente(fuente, resultado);
                const enVista = productos.filter((p) => segmento === "TODOS" || String(p.segmento || "UNISEX").toUpperCase() === (segmento || "UNISEX"));
                const categorias = [...new Set(enVista.map((p) => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
                categoryFilter.replaceChildren(new Option("Todas las categorías", ""), ...categorias.map((c) => new Option(c, c)));
                if (categorias.includes(categoriaInicial)) {
                    categoryFilter.value = categoriaInicial;
                }
                render();
            })
            .catch((error) => {
                console.error("No se pudo cargar el catálogo.", error);
                status.textContent = "No se pudo consultar el catálogo. ";
                const retry = document.createElement("button");
                retry.type = "button";
                retry.className = "btn btn-secondary";
                retry.textContent = "Reintentar";
                retry.addEventListener("click", cargar);
                status.append(retry);
                grid.replaceChildren();
            });
    }

    search.addEventListener("input", render);
    categoryFilter.addEventListener("change", render);
    cargar();
})();
