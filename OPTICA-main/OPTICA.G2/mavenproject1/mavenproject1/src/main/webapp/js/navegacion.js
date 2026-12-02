(function () {
    "use strict";

    const scriptUrl = document.currentScript.src;
    const appRoot = new URL("../", scriptUrl);
    const headerHost = document.querySelector("[data-site-header]");

    if (!headerHost) {
        throw new Error("Falta el contenedor [data-site-header] para la navegación.");
    }

    const page = headerHost.dataset.page || "";
    const href = (path) => new URL(path, appRoot).href;
    const links = [
        ["Hombres", "productos.html?segmento=HOMBRE"],
        ["Mujeres", "productos.html?segmento=MUJER"],
        ["Niños", "productos.html?segmento=KIDS"],
        ["Catálogo", "productos.html"],
        ["Examen de Vista", "servicios/cita.html"],
        ["Servicios", "servicios.html"],
        ["Contacto", "contacto.html"]
    ];

    headerHost.innerHTML = `
        <div class="promo-strip">Envíos a todo el país · <strong>Examen visual gratuito</strong> por la compra de tu montura + lunas</div>
        <header class="site-header">
            <div class="container nav-bar">
                <a href="${href("Index.html")}" class="brand">
                    <span class="brand-mark" aria-hidden="true">◉</span>
                    <span>Óptica Falcón</span>
                </a>
                <nav aria-label="Navegación principal">
                    <ul class="nav-links">
                        ${links.map(([label, path]) => {
                            const active = (page === "catalogo" && label === "Catálogo")
                                || (page === "examen" && label === "Examen de Vista")
                                || (page === "servicios" && label === "Servicios")
                                || (page === "contacto" && label === "Contacto");
                            return `<li><a href="${href(path)}"${active ? ' class="highlight" aria-current="page"' : ""}>${label}</a></li>`;
                        }).join("")}
                    </ul>
                </nav>
                <div class="nav-actions">
                    <button id="backButton" type="button" class="icon-btn back-button">← Volver</button>
                    <a href="${href("login.html")}" class="icon-btn">Perfil</a>
                    <button id="cartToggle" type="button" class="icon-btn cart-pill" aria-expanded="false" aria-controls="cartDrawer">
                        Carrito <span class="cart-badge" data-cart-count>0</span>
                    </button>
                </div>
            </div>
        </header>
    `;

    document.body.insertAdjacentHTML("beforeend", `
        <button id="cartBackdrop" class="cart-backdrop" type="button" aria-label="Cerrar carrito" hidden></button>
        <aside id="cartDrawer" class="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cartTitle" aria-hidden="true" inert>
            <div class="cart-drawer-header">
                <h2 id="cartTitle">Tu carrito</h2>
                <button class="cart-close" type="button" aria-label="Cerrar carrito">×</button>
            </div>
            <p id="cartError" class="cart-error" role="alert" hidden></p>
            <p id="cartEmpty" class="cart-empty">Aún no agregas productos.</p>
            <div id="cartLines" class="cart-lines" aria-live="polite"></div>
            <div class="cart-footer">
                <div class="cart-summary">
                    <strong>Total estimado</strong>
                    <strong id="cartTotal">S/ 0.00</strong>
                </div>
                <a class="btn btn-primary" href="${href("contacto.html")}">Consultar mi pedido</a>
                <p class="cart-note">El carrito se guarda en este navegador. El pedido se confirma con la óptica.</p>
                <button class="cart-clear" type="button" data-cart-action="clear">Vaciar carrito</button>
            </div>
        </aside>
    `);

    const backButton = document.getElementById("backButton");
    backButton.addEventListener("click", function () {
        const previousPage = document.referrer ? new URL(document.referrer) : null;
        if (previousPage
                && previousPage.origin === window.location.origin
                && previousPage.pathname.startsWith(appRoot.pathname)) {
            window.history.back();
            return;
        }
        window.location.assign(href("Index.html"));
    });
})();
