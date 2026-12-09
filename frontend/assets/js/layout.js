/*
 * Layout compartido: barra promocional, cabecera, pie de página, carrito y chat.
 * Cada página solo declara <body data-page="..."> y su contenido <main>.
 * Así el diseño es idéntico en todas las pestañas y se mantiene en un solo lugar.
 */
(function () {
    "use strict";

    const siteRoot = new URL("../../", document.currentScript.src);
    const href = (path) => new URL(path, siteRoot).href;
    const page = document.body.dataset.page || "";

    const menu = [
        { id: "hombres", label: "Hombres", path: "catalogo.html?segmento=HOMBRE" },
        { id: "mujeres", label: "Mujeres", path: "catalogo.html?segmento=MUJER" },
        { id: "ninos", label: "Niños", path: "catalogo.html?segmento=KIDS" },
        { id: "catalogo", label: "Catálogo", path: "catalogo.html" },
        { id: "cita", label: "Examen de Vista", path: "cita.html" },
        { id: "servicios", label: "Servicios", path: "servicios.html" },
        { id: "contacto", label: "Contacto", path: "contacto.html" }
    ];

    function activo(item) {
        if (page === "catalogo") {
            const segmento = new URLSearchParams(location.search).get("segmento");
            const mapa = { HOMBRE: "hombres", MUJER: "mujeres", KIDS: "ninos" };
            return item.id === (mapa[segmento] || "catalogo");
        }
        return item.id === page || (page === "reparacion" && item.id === "servicios");
    }

    const header = `
        <a class="sr-only" href="#contenido">Saltar al contenido</a>
        <div class="promo-strip">Envíos a todo el país · <strong>Examen visual gratuito</strong> por la compra de tu montura + lunas</div>
        <header class="site-header">
            <div class="container nav-bar">
                <a href="${href("index.html")}" class="brand" aria-label="Óptica Falcón, ir al inicio">
                    <img src="${href("assets/img/logo.svg")}" alt="Óptica Falcón" class="brand-logo" width="174" height="40">
                </a>
                <nav aria-label="Navegación principal">
                    <ul class="nav-links">
                        ${menu.map((item) => `<li><a href="${href(item.path)}"${activo(item) ? ' class="highlight" aria-current="page"' : ""}>${item.label}</a></li>`).join("")}
                    </ul>
                </nav>
                <div class="nav-actions">
                    <div class="account-menu">
                        <button type="button" class="icon-btn" id="accountLink" aria-haspopup="true" aria-expanded="false" aria-controls="accountDropdown">Mi cuenta</button>
                        <div class="account-dropdown" id="accountDropdown" hidden>
                            <div class="account-dropdown-head" id="accountHead"></div>
                            <nav aria-label="Opciones de mi cuenta" id="accountItems"></nav>
                        </div>
                    </div>
                    <button id="cartToggle" type="button" class="icon-btn cart-pill" aria-expanded="false" aria-controls="cartDrawer">
                        Carrito <span class="cart-badge" data-cart-count>0</span>
                    </button>
                </div>
            </div>
        </header>`;

    const footer = `
        <footer class="site-footer">
            <div class="container">
                <div class="footer-top">
                    <div>
                        <h3>Recibe promociones y cupones exclusivos</h3>
                        <p>Entérate primero de nuestras campañas y nuevas colecciones.</p>
                    </div>
                    <form class="newsletter-form" id="newsletterForm" novalidate>
                        <label class="sr-only" for="newsletterEmail">Correo electrónico</label>
                        <input type="email" id="newsletterEmail" name="correo" placeholder="Correo electrónico" autocomplete="email" required>
                        <button type="submit" class="btn btn-primary">¡Suscríbete!</button>
                        <p class="newsletter-status" id="newsletterStatus" role="status" aria-live="polite"></p>
                    </form>
                </div>
                <div class="footer-grid">
                    <div class="footer-col">
                        <h4>Legal</h4>
                        <ul>
                            <li><a href="${href("terminos.html")}">Términos y condiciones</a></li>
                            <li><a href="${href("privacidad.html")}">Política de privacidad</a></li>
                            <li><a href="${href("aviso-legal.html")}">Aviso legal</a></li>
                            <li><a href="${href("cupones.html")}">Cupones vigentes</a></li>
                        </ul>
                    </div>
                    <div class="footer-col">
                        <h4>Catálogo</h4>
                        <ul>
                            <li><a href="${href("catalogo.html")}">Ver todos los productos</a></li>
                            <li><a href="${href("catalogo.html?segmento=HOMBRE")}">Línea Hombre</a></li>
                            <li><a href="${href("catalogo.html?segmento=MUJER")}">Línea Mujer</a></li>
                            <li><a href="${href("catalogo.html?segmento=KIDS")}">Línea Kids</a></li>
                        </ul>
                    </div>
                    <div class="footer-col">
                        <h4>Servicios</h4>
                        <ul>
                            <li><a href="${href("cita.html")}">Reserva de cita visual</a></li>
                            <li><a href="${href("reparacion.html")}">Reparación de gafas</a></li>
                            <li><a href="${href("servicios.html")}">Todos los servicios</a></li>
                        </ul>
                    </div>
                    <div class="footer-col">
                        <h4>Atención al cliente</h4>
                        <ul>
                            <li><a href="${href("seguimiento.html")}">Seguimiento de pedido</a></li>
                            <li><a href="${href("soporte.html")}">Soporte técnico</a></li>
                            <li><a href="${href("contacto.html")}">Sucursal y horarios</a></li>
                            <li><a href="${href("nosotros.html")}">Sobre Óptica Falcón</a></li>
                            <li><a href="${href("cuenta.html")}">Mi cuenta</a></li>
                        </ul>
                    </div>
                </div>
                <div class="footer-brand-row">
                    <img src="${href("assets/img/logo-claro.svg")}" alt="Óptica Falcón" height="36">
                </div>
                <div class="footer-bottom">
                    © ${new Date().getFullYear()} Óptica Falcón — Todos los derechos reservados.
                    <span class="instance-badge" id="instanceBadge" title="Réplica del backend que atendió la última petición"></span>
                </div>
            </div>
        </footer>`;

    const cartDrawer = `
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
                <a class="btn btn-primary" id="cartCheckout" href="${href("pedido.html")}">Solicitar pedido</a>
                <p class="cart-note">El carrito se guarda en este navegador. La óptica confirma stock y pago contigo.</p>
                <button class="cart-clear" type="button" data-cart-action="clear">Vaciar carrito</button>
            </div>
        </aside>`;

    const chat = `
        <button id="chatButton" type="button" aria-label="Abrir asistente óptico" aria-expanded="false" aria-controls="chatContainer">💬</button>
        <div id="chatContainer" role="dialog" aria-label="Asistente óptico">
            <div class="chat-header">
                <span>Asistente Óptico</span>
                <button type="button" class="chat-close" id="chatClose" aria-label="Cerrar asistente">✕</button>
            </div>
            <div id="chatbox" aria-live="polite">
                <div class="message bot">¡Hola! Pregúntame por horarios, citas, precios, reparaciones o pagos.</div>
            </div>
            <div id="suggestions"></div>
            <div class="chat-input-wrap">
                <label class="sr-only" for="userInput">Escribe tu consulta</label>
                <input type="text" id="userInput" placeholder="Escribe tu consulta y presiona Enter..." autocomplete="off">
            </div>
        </div>`;

    document.body.insertAdjacentHTML("afterbegin", header);
    document.body.insertAdjacentHTML("beforeend", footer + cartDrawer + chat);

    /* ---------- Usuario con sesión iniciada (Supabase la guarda en el navegador) ---------- */
    function usuarioGuardado() {
        try {
            const ref = new URL(window.OPTICA_CONFIG.supabaseUrl).hostname.split(".")[0];
            const sesion = JSON.parse(window.localStorage.getItem(`sb-${ref}-auth-token`) || "null");
            return sesion && sesion.user && sesion.user.email_confirmed_at ? sesion.user : null;
        } catch (error) {
            return null;
        }
    }

    const opcionesConSesion = [
        ["👤", "Mi perfil", "cuenta.html#resumen"],
        ["📦", "Mis pedidos", "cuenta.html#pedidos"],
        ["👓", "Mis citas", "cuenta.html#citas"],
        ["🚚", "Seguimiento de pedido", "seguimiento.html"],
        ["⚙️", "Configuración", "cuenta.html#configuracion"],
        ["💬", "Soporte técnico", "soporte.html"],
        ["↪", "Cerrar sesión", "cuenta.html#salir"]
    ];
    const opcionesSinSesion = [
        ["🔑", "Iniciar sesión", "cuenta.html"],
        ["✨", "Crear cuenta", "cuenta.html#registro"],
        ["🚚", "Seguimiento de pedido", "seguimiento.html"],
        ["💬", "Soporte técnico", "soporte.html"]
    ];

    function pintarUsuario() {
        const boton = document.getElementById("accountLink");
        const usuario = usuarioGuardado();
        const nombre = usuario && usuario.user_metadata && usuario.user_metadata.nombre
            ? String(usuario.user_metadata.nombre).split(" ")[0]
            : "";
        boton.textContent = `${usuario ? "👤 " + (nombre || "Mi cuenta") : "Mi cuenta"} ▾`;
        boton.classList.toggle("is-logged", Boolean(usuario));

        const cabecera = document.getElementById("accountHead");
        cabecera.replaceChildren();
        const titulo = document.createElement("strong");
        const detalle = document.createElement("span");
        titulo.textContent = usuario ? `Hola, ${nombre || "cliente"}` : "Bienvenido a Óptica Falcón";
        detalle.textContent = usuario ? usuario.email : "Inicia sesión para ver tus pedidos y citas";
        cabecera.append(titulo, detalle);

        const items = (usuario ? opcionesConSesion : opcionesSinSesion).map(([icono, texto, ruta]) => {
            const a = document.createElement("a");
            a.href = href(ruta);
            a.className = texto === "Cerrar sesión" ? "is-danger" : "";
            const i = document.createElement("span");
            i.setAttribute("aria-hidden", "true");
            i.textContent = icono;
            a.append(i, document.createTextNode(texto));
            return a;
        });
        document.getElementById("accountItems").replaceChildren(...items);
    }

    function setMenuCuenta(abierto) {
        document.getElementById("accountDropdown").hidden = !abierto;
        document.getElementById("accountLink").setAttribute("aria-expanded", String(abierto));
    }

    document.getElementById("accountLink").addEventListener("click", (event) => {
        event.stopPropagation();
        setMenuCuenta(document.getElementById("accountDropdown").hidden);
    });
    document.addEventListener("click", (event) => {
        if (!event.target.closest(".account-menu")) setMenuCuenta(false);
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") setMenuCuenta(false);
    });
    document.getElementById("accountItems").addEventListener("click", () => setMenuCuenta(false));

    pintarUsuario();
    window.addEventListener("storage", (event) => {
        if (!event.key || event.key.includes("auth-token")) pintarUsuario();
    });
    window.OpticaLayout = { pintarUsuario };

    /* ---------- Carrito ---------- */
    window.OpticaCart.bind();

    /* ---------- Suscripción (tabla suscriptores en Supabase) ---------- */
    const newsletterForm = document.getElementById("newsletterForm");
    const newsletterStatus = document.getElementById("newsletterStatus");
    newsletterForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const input = document.getElementById("newsletterEmail");
        if (!input.checkValidity()) {
            newsletterStatus.textContent = "Ingresa un correo electrónico válido.";
            return;
        }
        const button = newsletterForm.querySelector("button");
        button.disabled = true;
        newsletterStatus.textContent = "Registrando...";
        try {
            await window.OpticaApi.enviar("suscripciones", { correo: input.value.trim().toLowerCase() });
            newsletterStatus.textContent = "¡Gracias por suscribirte a Óptica Falcón!";
            newsletterForm.reset();
        } catch (error) {
            console.error("No se pudo registrar la suscripción.", error);
            newsletterStatus.textContent = "No pudimos registrarte ahora. Inténtalo más tarde.";
        } finally {
            button.disabled = false;
        }
    });

    /* ---------- Instancia del backend (demostración del balanceo de carga) ---------- */
    window.OpticaApi.getInfo()
        .then((info) => {
            document.getElementById("instanceBadge").textContent = `API: ${info.instancia}`;
        })
        .catch(() => { /* Sitio estático sin API: no se muestra la insignia. */ });

    /* ---------- Asistente (chat) ---------- */
    const chatButton = document.getElementById("chatButton");
    const chatContainer = document.getElementById("chatContainer");
    const chatbox = document.getElementById("chatbox");
    const userInput = document.getElementById("userInput");
    const suggestions = document.getElementById("suggestions");
    const respuestas = {
        hola: "¡Hola! ¿Cómo puedo ayudarte con tus lentes hoy?",
        horarios: "Atendemos de lunes a sábado de 10:00 a 20:30 y domingos de 9:00 a 14:00.",
        cita: "Puedes reservar tu examen visual en la sección «Examen de Vista» del menú.",
        servicios: "Ofrecemos exámenes visuales, venta de monturas, lentes de contacto y reparación de gafas.",
        precios: "Tenemos accesorios desde S/ 9.90, monturas desde S/ 94.90 y gafas de sol desde S/ 79.90. Revisa el catálogo para ver todos los precios.",
        reparacion: "Solicita la revisión de tus gafas en Servicios → Reparación de gafas.",
        pagos: "Aceptamos tarjetas Visa, Mastercard, American Express, Diners y billeteras como Yape y Plin.",
        ubicacion: "Estamos en Av. Lindbergh Mz. L lote 26, Villa Alejandro, Lima. Mira el mapa en Contacto.",
        cupones: "Revisa los cupones vigentes en el pie de página → Cupones vigentes.",
        pedido: "Consulta el estado de tu pedido con tu código en el pie de página → Seguimiento de pedido."
    };

    function setChat(open) {
        chatContainer.classList.toggle("is-open", open);
        chatButton.setAttribute("aria-expanded", String(open));
        if (open) {
            userInput.focus();
        }
    }

    function mensaje(texto, tipo) {
        const div = document.createElement("div");
        div.className = `message ${tipo}`;
        div.textContent = texto;
        chatbox.appendChild(div);
        chatbox.scrollTop = chatbox.scrollHeight;
    }

    function normalizar(texto) {
        return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    }

    function enviarMensaje() {
        const texto = userInput.value.trim();
        if (!texto) {
            return;
        }
        mensaje(texto, "user");
        const clave = Object.keys(respuestas).find((k) => normalizar(texto).includes(k));
        mensaje(clave ? respuestas[clave]
            : "Gracias por escribirnos. Prueba con: horarios, cita, precios, pedido, reparacion, pagos o ubicacion.", "bot");
        userInput.value = "";
        suggestions.style.display = "none";
    }

    chatButton.addEventListener("click", () => setChat(!chatContainer.classList.contains("is-open")));
    document.getElementById("chatClose").addEventListener("click", () => setChat(false));
    userInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            enviarMensaje();
        } else if (event.key === "Escape") {
            setChat(false);
        }
    });
    userInput.addEventListener("input", () => {
        const valor = normalizar(userInput.value.trim());
        suggestions.replaceChildren();
        const coincidencias = valor ? Object.keys(respuestas).filter((k) => k.startsWith(valor)) : [];
        coincidencias.forEach((sugerencia) => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "suggestion-chip";
            chip.textContent = sugerencia;
            chip.addEventListener("click", () => {
                userInput.value = sugerencia;
                enviarMensaje();
            });
            suggestions.appendChild(chip);
        });
        suggestions.style.display = coincidencias.length ? "block" : "none";
    });
})();
