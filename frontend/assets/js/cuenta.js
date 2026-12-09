/* Autenticación con Supabase Auth (correo + contraseña). */
(function () {
    "use strict";

    const cfg = window.OPTICA_CONFIG;
    const status = document.getElementById("authStatus");
    const loginForm = document.getElementById("loginForm");
    const registroForm = document.getElementById("registroForm");
    const session = document.getElementById("authSession");
    const tabs = document.getElementById("authTabs");
    const tabLogin = document.getElementById("tabLogin");
    const tabRegistro = document.getElementById("tabRegistro");

    function estado(texto, tipo) {
        status.textContent = texto;
        status.classList.remove("is-error", "is-success");
        if (tipo) {
            status.classList.add(`is-${tipo}`);
        }
    }

    function mostrarTab(registro) {
        tabLogin.setAttribute("aria-selected", String(!registro));
        tabRegistro.setAttribute("aria-selected", String(registro));
        loginForm.hidden = registro;
        registroForm.hidden = !registro;
        estado("");
    }

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
        estado("No se pudo cargar el servicio de autenticación. Revisa tu conexión a internet.", "error");
        loginForm.querySelector("button").disabled = true;
        registroForm.querySelector("button").disabled = true;
        return;
    }

    const client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true }
    });

    const bienvenida = new URLSearchParams(window.location.search).get("bienvenida") === "1";

    function pintarSesion(user) {
        const conectado = Boolean(user);
        session.hidden = !conectado;
        tabs.hidden = conectado;
        loginForm.hidden = conectado || tabRegistro.getAttribute("aria-selected") === "true";
        registroForm.hidden = conectado || tabLogin.getAttribute("aria-selected") === "true";
        if (conectado) {
            const nombre = (user.user_metadata && user.user_metadata.nombre) || "";
            document.getElementById("sessionGreeting").textContent = bienvenida
                ? `¡Bienvenido${nombre ? ", " + nombre : ""}! Tu correo fue confirmado`
                : (nombre ? `Hola, ${nombre}` : "¡Hola!");
            document.getElementById("sessionEmail").textContent = `Sesión iniciada como ${user.email}`;
        }
    }

    function traducir(error) {
        const mensaje = String(error && error.message || "");
        if (/invalid login credentials/i.test(mensaje)) return "Correo o contraseña incorrectos.";
        if (/email not confirmed/i.test(mensaje)) return "Confirma tu correo con el enlace que te enviamos antes de iniciar sesión.";
        if (/already registered/i.test(mensaje)) return "Ese correo ya tiene una cuenta. Inicia sesión.";
        if (/password/i.test(mensaje)) return "La contraseña no cumple los requisitos mínimos.";
        return "No se pudo completar la operación. Inténtalo nuevamente.";
    }

    // Error al volver desde el enlace del correo (vencido o ya usado)
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("error")) {
        estado(hash.get("error_code") === "otp_expired"
            ? "El enlace de confirmación venció o ya fue usado. Inicia sesión; si no puedes, crea la cuenta otra vez para recibir un enlace nuevo."
            : "No se pudo confirmar la cuenta. Inténtalo nuevamente.", "error");
        history.replaceState(null, "", window.location.pathname);
    }

    tabLogin.addEventListener("click", () => mostrarTab(false));
    tabRegistro.addEventListener("click", () => mostrarTab(true));

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!loginForm.reportValidity()) return;
        const boton = loginForm.querySelector("button");
        boton.disabled = true;
        estado("Verificando...");
        const { error } = await client.auth.signInWithPassword({
            email: loginForm.email.value.trim(),
            password: loginForm.password.value
        });
        boton.disabled = false;
        if (error) {
            console.warn("Error de inicio de sesión", error);
            estado(traducir(error), "error");
            return;
        }
        loginForm.reset();
        estado("Sesión iniciada.", "success");
    });

    registroForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!registroForm.reportValidity()) return;
        const boton = registroForm.querySelector("button");
        boton.disabled = true;
        estado("Creando tu cuenta...");
        const { data, error } = await client.auth.signUp({
            email: registroForm.email.value.trim(),
            password: registroForm.password.value,
            options: {
                data: { nombre: registroForm.nombre.value.trim() },
                // El enlace del correo de confirmación vuelve a esta página con la sesión iniciada
                emailRedirectTo: new URL("cuenta.html?bienvenida=1", window.location.href).href
            }
        });
        boton.disabled = false;
        if (error) {
            console.warn("Error de registro", error);
            estado(traducir(error), "error");
            return;
        }
        // Supabase no revela si el correo ya existe: devuelve un usuario sin identidades
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            mostrarTab(false);
            estado("Ese correo ya tiene una cuenta. Inicia sesión.", "error");
            return;
        }
        const correo = registroForm.email.value.trim();
        registroForm.reset();
        if (data.session) {
            // La confirmación por correo está desactivada: la sesión ya está iniciada
            window.location.assign("cuenta.html?bienvenida=1");
            return;
        }
        window.location.assign(`confirmar-correo.html?email=${encodeURIComponent(correo)}`);
    });

    document.getElementById("logoutButton").addEventListener("click", async () => {
        await client.auth.signOut();
        estado("Cerraste sesión.", "success");
    });

    client.auth.onAuthStateChange((_evento, sesion) => {
        pintarSesion(sesion ? sesion.user : null);
        setTimeout(() => window.OpticaLayout && window.OpticaLayout.pintarUsuario(), 0);
    });
    client.auth.getSession().then(({ data }) => pintarSesion(data.session ? data.session.user : null));
})();
