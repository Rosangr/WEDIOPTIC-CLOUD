/* Mi cuenta: inicio de sesión, registro y panel del cliente (Supabase Auth). */
(function () {
    "use strict";

    const cfg = window.OPTICA_CONFIG;
    const $ = (id) => document.getElementById(id);
    const status = $("authStatus");
    const loginForm = $("loginForm");
    const registroForm = $("registroForm");
    const tabLogin = $("tabLogin");
    const tabRegistro = $("tabRegistro");
    const paneles = ["resumen", "pedidos", "citas", "configuracion"];
    const bienvenida = new URLSearchParams(window.location.search).get("bienvenida") === "1";
    let usuarioActual = null;
    let recuperandoClave = false;

    const textosEstado = {
        CREADO: "Recibido", CONFIRMADO: "Confirmado", ENTREGADO: "Entregado", CANCELADO: "Cancelado",
        PENDIENTE: "Pendiente", CONFIRMADA: "Confirmada", ATENDIDA: "Atendida", CANCELADA: "Cancelada",
        RECIBIDA: "Recibida", EN_TALLER: "En taller", LISTA: "Lista para recoger"
    };
    const turnos = { MANANA: "Mañana", TARDE: "Tarde", NOCHE: "Noche" };

    function estado(el, texto, tipo) {
        el.textContent = texto;
        el.classList.remove("is-error", "is-success");
        if (tipo) el.classList.add(`is-${tipo}`);
    }

    function mostrarTab(registro) {
        tabLogin.setAttribute("aria-selected", String(!registro));
        tabRegistro.setAttribute("aria-selected", String(registro));
        loginForm.hidden = registro;
        registroForm.hidden = !registro;
        estado(status, "");
    }

    function traducir(error) {
        const mensaje = String(error && error.message || "");
        if (/invalid login credentials/i.test(mensaje)) return "Correo o contraseña incorrectos.";
        if (/email not confirmed/i.test(mensaje)) return "Confirma tu correo con el enlace que te enviamos antes de iniciar sesión.";
        if (/already registered/i.test(mensaje)) return "Ese correo ya tiene una cuenta. Inicia sesión.";
        if (/rate limit|seconds/i.test(mensaje)) return "Demasiados intentos. Espera un momento y vuelve a intentarlo.";
        if (/different from the old/i.test(mensaje)) return "La nueva contraseña debe ser distinta a la anterior.";
        if (/password/i.test(mensaje)) return "La contraseña no cumple los requisitos mínimos.";
        return "No se pudo completar la operación. Inténtalo nuevamente.";
    }

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
        estado(status, "No se pudo cargar el servicio de cuentas. Revisa tu conexión a internet.", "error");
        loginForm.querySelector("button[type='submit']").disabled = true;
        registroForm.querySelector("button[type='submit']").disabled = true;
        return;
    }

    const client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true }
    });

    /* ---------- Error al volver desde un enlace de correo vencido ---------- */
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    if (hashParams.get("error")) {
        estado(status, hashParams.get("error_code") === "otp_expired"
            ? "El enlace venció o ya fue usado. Inicia sesión o pide uno nuevo."
            : "No se pudo completar la acción del enlace. Inténtalo nuevamente.", "error");
        history.replaceState(null, "", window.location.pathname);
    }

    /* ---------- Navegación del panel (#resumen, #pedidos, #citas, #configuracion, #salir) ---------- */
    async function irA(hash) {
        const destino = (hash || "").replace("#", "");
        if (destino === "salir") {
            await client.auth.signOut();
            history.replaceState(null, "", window.location.pathname);
            estado(status, "Cerraste sesión.", "success");
            return;
        }
        if (!usuarioActual) {
            if (destino === "registro") mostrarTab(true);
            return;
        }
        const panel = paneles.includes(destino) ? destino : "resumen";
        paneles.forEach((p) => { $(`panel-${p}`).hidden = p !== panel; });
        document.querySelectorAll(".dash-nav a[data-panel]").forEach((a) => {
            a.toggleAttribute("aria-current", a.dataset.panel === panel);
        });
    }

    window.addEventListener("hashchange", () => irA(window.location.hash));

    /* ---------- Datos del panel ---------- */
    function fecha(valor) {
        return window.OpticaPedidos.fecha(valor);
    }

    function insignia(valor) {
        const span = document.createElement("span");
        span.className = `badge badge-${String(valor).toLowerCase()}`;
        span.textContent = textosEstado[valor] || valor;
        return span;
    }

    function tarjetaPedido(p) {
        const card = document.createElement("article");
        card.className = "order-card";
        const cabeza = document.createElement("div");
        cabeza.className = "order-card-head";
        const codigo = document.createElement("strong");
        codigo.textContent = p.codigo;
        cabeza.append(codigo, insignia(p.estado));
        const detalle = document.createElement("p");
        const n = (p.items || []).reduce((t, i) => t + Number(i.cantidad), 0);
        detalle.textContent = `${fecha(p.creado_en)} · ${n} producto${n === 1 ? "" : "s"} · ${window.OpticaCart.formatPrice(Number(p.total_soles))}`;
        const pago = document.createElement("p");
        pago.className = "order-card-pay";
        pago.textContent = window.OpticaPedidos.describirPago(p);
        const acciones = document.createElement("div");
        acciones.className = "order-card-actions";
        const ver = document.createElement("a");
        ver.className = "btn btn-emerald";
        ver.href = `seguimiento.html?codigo=${encodeURIComponent(p.codigo)}`;
        ver.textContent = "Ver seguimiento";
        const pdf = document.createElement("button");
        pdf.type = "button";
        pdf.className = "btn btn-secondary";
        pdf.textContent = "Comprobante (PDF)";
        pdf.addEventListener("click", () => window.OpticaPedidos.descargar(p));
        const ayuda = document.createElement("a");
        ayuda.className = "link-btn";
        ayuda.href = `soporte.html?codigo=${encodeURIComponent(p.codigo)}`;
        ayuda.textContent = "¿Problemas con este pedido?";
        acciones.append(ver, pdf, ayuda);
        card.append(cabeza, detalle, pago, acciones);
        return card;
    }

    function tarjetaCita(c, tipo) {
        const card = document.createElement("article");
        card.className = "order-card";
        const cabeza = document.createElement("div");
        cabeza.className = "order-card-head";
        const titulo = document.createElement("strong");
        titulo.textContent = tipo === "cita" ? "Examen de vista" : `Reparación: ${c.producto}`;
        cabeza.append(titulo, insignia(c.estado));
        const detalle = document.createElement("p");
        detalle.textContent = tipo === "cita"
            ? `${new Date(c.fecha_cita + "T12:00:00").toLocaleDateString("es-PE", { dateStyle: "full" })} · Turno ${turnos[c.turno] || c.turno}`
            : `Fecha preferida: ${new Date(c.fecha_preferida + "T12:00:00").toLocaleDateString("es-PE", { dateStyle: "long" })}`;
        card.append(cabeza, detalle);
        return card;
    }

    function vacio(texto, enlace, etiqueta) {
        const div = document.createElement("div");
        div.className = "catalog-message";
        div.append(document.createTextNode(texto + " "));
        const a = document.createElement("a");
        a.href = enlace;
        a.textContent = etiqueta;
        a.style.fontWeight = "700";
        a.style.color = "var(--emerald-800)";
        div.append(a);
        return div;
    }

    async function cargarPedidos() {
        estado($("pedidosEstado"), "Cargando tus pedidos...");
        const { data, error } = await client.from("pedidos")
            .select("codigo_seguimiento, estado, nombre_cliente, items, total_soles, notas, metodo_pago, pago_detalle, estado_pago, creado_en, actualizado_en")
            .order("creado_en", { ascending: false });
        if (error) {
            console.warn("No se pudieron cargar los pedidos", error);
            estado($("pedidosEstado"), "No pudimos cargar tus pedidos en este momento.", "error");
            return [];
        }
        estado($("pedidosEstado"), "");
        const pedidos = (data || []).filter((p) => p.codigo_seguimiento).map((p) => Object.assign({ codigo: p.codigo_seguimiento }, p));
        $("listaPedidos").replaceChildren(...(pedidos.length
            ? pedidos.map(tarjetaPedido)
            : [vacio("Aún no tienes pedidos con esta cuenta.", "catalogo.html", "Ir al catálogo")]));
        return pedidos;
    }

    async function cargarCitas() {
        estado($("citasEstado"), "Cargando tus citas...");
        const [citas, reparaciones] = await Promise.all([
            client.from("citas_visuales").select("fecha_cita, turno, estado, creado_en").order("fecha_cita", { ascending: false }),
            client.from("reparaciones").select("producto, fecha_preferida, estado, creado_en").order("creado_en", { ascending: false })
        ]);
        if (citas.error || reparaciones.error) {
            estado($("citasEstado"), "No pudimos cargar tus citas en este momento.", "error");
            return 0;
        }
        estado($("citasEstado"), "");
        const tarjetas = [
            ...(citas.data || []).map((c) => tarjetaCita(c, "cita")),
            ...(reparaciones.data || []).map((r) => tarjetaCita(r, "reparacion"))
        ];
        $("listaCitas").replaceChildren(...(tarjetas.length
            ? tarjetas
            : [vacio("Aún no tienes citas registradas.", "cita.html", "Reservar examen de vista")]));
        return (citas.data || []).length;
    }

    async function cargarPanel(user) {
        const nombre = (user.user_metadata && user.user_metadata.nombre) || "";
        const primerNombre = nombre.split(" ")[0];
        $("dashNombre").textContent = nombre || "Cliente";
        $("dashEmail").textContent = user.email;
        $("dashAvatar").textContent = (nombre || user.email || "?").trim().charAt(0).toUpperCase();
        $("saludo").textContent = primerNombre ? `Hola, ${primerNombre}` : "¡Hola!";
        $("bienvenidaBanner").hidden = !bienvenida;
        $("perfilNombre").value = nombre;
        $("perfilTelefono").value = (user.user_metadata && user.user_metadata.telefono) || "";
        $("perfilEmail").value = user.email;

        const [pedidos, numCitas] = await Promise.all([cargarPedidos(), cargarCitas()]);
        $("statPedidos").textContent = String(pedidos.length);
        $("statEnCurso").textContent = String(pedidos.filter((p) => p.estado === "CREADO" || p.estado === "CONFIRMADO").length);
        $("statCitas").textContent = String(numCitas);
    }

    function pintarSesion(user) {
        const conectado = Boolean(user);
        const cambio = (usuarioActual && usuarioActual.id) !== (user && user.id);
        usuarioActual = user;
        $("authLayout").hidden = conectado;
        $("dashboard").hidden = !conectado;
        if (window.OpticaLayout) setTimeout(() => window.OpticaLayout.pintarUsuario(), 0);
        if (conectado && cambio) {
            cargarPanel(user);
        }
        if (conectado) {
            irA(recuperandoClave ? "#configuracion" : window.location.hash);
        } else if (window.location.hash === "#registro") {
            mostrarTab(true);
        }
    }

    /* ---------- Iniciar sesión / registrarse ---------- */
    tabLogin.addEventListener("click", () => mostrarTab(false));
    tabRegistro.addEventListener("click", () => mostrarTab(true));

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!loginForm.reportValidity()) return;
        const boton = loginForm.querySelector("button[type='submit']");
        boton.disabled = true;
        estado(status, "Verificando...");
        const { error } = await client.auth.signInWithPassword({
            email: loginForm.email.value.trim(),
            password: loginForm.password.value
        });
        boton.disabled = false;
        if (error) {
            estado(status, traducir(error), "error");
            return;
        }
        loginForm.reset();
        estado(status, "");
    });

    $("olvideClave").addEventListener("click", async () => {
        const correo = loginForm.email.value.trim();
        if (!loginForm.email.checkValidity() || !correo) {
            estado(status, "Escribe tu correo arriba y vuelve a pulsar «¿Olvidaste tu contraseña?».", "error");
            loginForm.email.focus();
            return;
        }
        estado(status, "Enviando enlace...");
        const { error } = await client.auth.resetPasswordForEmail(correo, {
            redirectTo: new URL("cuenta.html#configuracion", window.location.href).href
        });
        estado(status, error ? traducir(error) : "Te enviamos un correo con un enlace para crear una nueva contraseña.", error ? "error" : "success");
    });

    registroForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!registroForm.reportValidity()) return;
        const boton = registroForm.querySelector("button[type='submit']");
        boton.disabled = true;
        estado(status, "Creando tu cuenta...");
        const correo = registroForm.email.value.trim();
        const { data, error } = await client.auth.signUp({
            email: correo,
            password: registroForm.password.value,
            options: {
                data: { nombre: registroForm.nombre.value.trim() },
                emailRedirectTo: new URL("cuenta.html?bienvenida=1", window.location.href).href
            }
        });
        boton.disabled = false;
        if (error) {
            estado(status, traducir(error), "error");
            return;
        }
        // Supabase no revela si el correo ya existe: devuelve un usuario sin identidades
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            mostrarTab(false);
            estado(status, "Ese correo ya tiene una cuenta. Inicia sesión.", "error");
            return;
        }
        registroForm.reset();
        if (data.session) {
            window.location.assign("cuenta.html?bienvenida=1");
            return;
        }
        window.location.assign(`confirmar-correo.html?email=${encodeURIComponent(correo)}`);
    });

    /* ---------- Configuración ---------- */
    $("perfilForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        const nombre = $("perfilNombre").value.trim();
        estado($("perfilEstado"), "Guardando...");
        const { data, error } = await client.auth.updateUser({
            data: { nombre, telefono: $("perfilTelefono").value.trim() }
        });
        if (error) {
            estado($("perfilEstado"), traducir(error), "error");
            return;
        }
        usuarioActual = data.user;
        $("dashNombre").textContent = nombre;
        $("saludo").textContent = `Hola, ${nombre.split(" ")[0]}`;
        $("dashAvatar").textContent = nombre.charAt(0).toUpperCase();
        estado($("perfilEstado"), "¡Datos actualizados!", "success");
        setTimeout(() => window.OpticaLayout && window.OpticaLayout.pintarUsuario(), 300);
    });

    $("claveForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        if ($("claveNueva").value !== $("claveRepetir").value) {
            estado($("claveEstado"), "Las contraseñas no coinciden.", "error");
            return;
        }
        estado($("claveEstado"), "Actualizando...");
        const { error } = await client.auth.updateUser({ password: $("claveNueva").value });
        if (error) {
            estado($("claveEstado"), traducir(error), "error");
            return;
        }
        form.reset();
        recuperandoClave = false;
        $("claveTitulo").textContent = "Cambiar contraseña";
        estado($("claveEstado"), "¡Contraseña actualizada!", "success");
    });

    /* ---------- Sesión ---------- */
    client.auth.onAuthStateChange((evento, sesion) => {
        if (evento === "PASSWORD_RECOVERY") {
            recuperandoClave = true;
            $("claveTitulo").textContent = "Crea tu nueva contraseña";
        }
        pintarSesion(sesion ? sesion.user : null);
    });
    client.auth.getSession().then(({ data }) => pintarSesion(data.session ? data.session.user : null));
    if (window.location.hash === "#salir") irA("#salir");
})();
