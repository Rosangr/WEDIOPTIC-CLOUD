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

    function pintarSesion(user) {
        const conectado = Boolean(user);
        session.hidden = !conectado;
        tabs.hidden = conectado;
        loginForm.hidden = conectado || tabRegistro.getAttribute("aria-selected") === "true";
        registroForm.hidden = conectado || tabLogin.getAttribute("aria-selected") === "true";
        if (conectado) {
            const nombre = (user.user_metadata && user.user_metadata.nombre) || "";
            document.getElementById("sessionGreeting").textContent = nombre ? `Hola, ${nombre}` : "¡Hola!";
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
            options: { data: { nombre: registroForm.nombre.value.trim() } }
        });
        boton.disabled = false;
        if (error) {
            console.warn("Error de registro", error);
            estado(traducir(error), "error");
            return;
        }
        registroForm.reset();
        estado(data.session
            ? "¡Cuenta creada! Ya iniciaste sesión."
            : "¡Cuenta creada! Revisa tu correo para confirmarla y luego inicia sesión.", "success");
        if (!data.session) mostrarTab(false);
    });

    document.getElementById("logoutButton").addEventListener("click", async () => {
        await client.auth.signOut();
        estado("Cerraste sesión.", "success");
    });

    client.auth.onAuthStateChange((_evento, sesion) => pintarSesion(sesion ? sesion.user : null));
    client.auth.getSession().then(({ data }) => pintarSesion(data.session ? data.session.user : null));
})();
