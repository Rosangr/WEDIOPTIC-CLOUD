/* Página de inicio: carrusel de banners y productos destacados. */
(function () {
    "use strict";

    /* ---------- Carrusel ---------- */
    const track = document.getElementById("carouselTrack");
    const slides = track.querySelectorAll(".carousel-slide");
    const dots = document.getElementById("carouselDots");
    let indice = 0;
    let temporizador = null;

    function mover(destino) {
        indice = (destino + slides.length) % slides.length;
        track.style.transform = `translateX(-${indice * 100}%)`;
        dots.querySelectorAll("button").forEach((dot, i) => dot.setAttribute("aria-current", String(i === indice)));
    }

    function reiniciarAutoplay() {
        clearInterval(temporizador);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            temporizador = setInterval(() => mover(indice + 1), 5000);
        }
    }

    slides.forEach((_, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.setAttribute("aria-label", `Ir al banner ${i + 1}`);
        dot.addEventListener("click", () => { mover(i); reiniciarAutoplay(); });
        dots.appendChild(dot);
    });
    document.querySelectorAll("[data-carousel]").forEach((button) => {
        button.addEventListener("click", () => {
            mover(indice + Number(button.dataset.carousel));
            reiniciarAutoplay();
        });
    });
    mover(0);
    reiniciarAutoplay();

    /* ---------- Destacados ---------- */
    const grid = document.getElementById("featuredProducts");
    const fuente = document.getElementById("dataSource");
    window.OpticaProductos.esqueletos(grid, 4);

    window.OpticaApi.getProductos()
        .then((resultado) => {
            window.OpticaProductos.pintarFuente(fuente, resultado);
            const ids = [9, 17, 44, 55];
            const destacados = ids.map((id) => resultado.items.find((p) => Number(p.id) === id)).filter(Boolean);
            if (destacados.length < 4) {
                destacados.push(...resultado.items.filter((p) => !destacados.includes(p)).slice(0, 4 - destacados.length));
            }
            grid.replaceChildren(...destacados.map((p) => window.OpticaProductos.crearTarjeta(p, () => window.OpticaCart.setDrawerOpen(true))));
        })
        .catch((error) => {
            console.error("No se pudieron cargar los productos destacados.", error);
            const mensaje = document.createElement("p");
            mensaje.className = "catalog-message is-error";
            mensaje.textContent = "No pudimos cargar los productos destacados. Visita el catálogo completo.";
            grid.replaceChildren(mensaje);
        });
})();
