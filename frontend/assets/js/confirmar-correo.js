/*
 * Espera la confirmación del correo. Cuando la persona pulsa el enlace del correo
 * (en otra pestaña), Supabase guarda la sesión en el navegador y esta página lo detecta
 * sola: muestra "¡Correo confirmado!" y lleva a la cuenta con la sesión iniciada.
 */
(function () {
    "use strict";

    const cfg = window.OPTICA_CONFIG;
    const correo = new URLSearchParams(window.location.search).get("email") || "";
    const status = document.getElementById("confirmStatus");
    const reenviar = document.getElementById("reenviar");
    const barra = document.getElementById("confirmBar");
    const ESPERA_REENVIO = 60;
    const DURACION_ESTIMADA = 120;
    let segundos = 0;
    let terminado = false;

    if (correo) {
        document.getElementById("confirmEmail").textContent = correo;
    }

    function estado(texto, tipo) {
        status.textContent = texto;
        status.classList.remove("is-error", "is-success");
        if (tipo) status.classList.add(`is-${tipo}`);
    }

    function confirmado() {
        if (terminado) return;
        terminado = true;
        document.getElementById("esperando").hidden = true;
        document.getElementById("confirmado").hidden = false;
        document.getElementById("confirmCard").classList.add("is-done");
        setTimeout(() => window.location.assign("cuenta.html?bienvenida=1"), 2500);
    }

    /* Cuenta regresiva para reenviar y barra de tiempo estimado */
    let desdeEnvio = 0;
    const reloj = setInterval(() => {
        if (terminado) {
            clearInterval(reloj);
            return;
        }
        segundos++;
        desdeEnvio++;
        barra.style.width = `${Math.min(100, (segundos / DURACION_ESTIMADA) * 100)}%`;
        const faltan = ESPERA_REENVIO - desdeEnvio;
        if (faltan > 0) {
            reenviar.disabled = true;
            reenviar.textContent = `Reenviar correo (${faltan} s)`;
        } else if (reenviar.disabled && reenviar.dataset.enviando !== "1") {
            reenviar.disabled = false;
            reenviar.textContent = "Reenviar correo";
        }
    }, 1000);

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
        estado("No se pudo conectar con el servicio de cuentas. Revisa tu conexión a internet.", "error");
        return;
    }

    const client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true }
    });

    async function revisarSesion() {
        if (terminado) return;
        const { data } = await client.auth.getSession();
        if (data.session && data.session.user && data.session.user.email_confirmed_at) {
            confirmado();
        }
    }

    // 1) Aviso inmediato cuando la otra pestaña inicia sesión
    client.auth.onAuthStateChange((evento, sesion) => {
        if (sesion && sesion.user && sesion.user.email_confirmed_at) confirmado();
    });
    // 2) Respaldo: cambios en el almacenamiento del navegador y revisión periódica
    window.addEventListener("storage", (event) => {
        if (event.key && event.key.includes("auth-token")) revisarSesion();
    });
    setInterval(revisarSesion, 3000);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) revisarSesion();
    });
    revisarSesion();

    reenviar.addEventListener("click", async () => {
        if (!correo) {
            estado("Vuelve a la página Mi cuenta y crea la cuenta otra vez.", "error");
            return;
        }
        reenviar.disabled = true;
        reenviar.dataset.enviando = "1";
        estado("Reenviando...");
        const { error } = await client.auth.resend({
            type: "signup",
            email: correo,
            options: { emailRedirectTo: new URL("cuenta.html?bienvenida=1", window.location.href).href }
        });
        reenviar.dataset.enviando = "";
        desdeEnvio = 0;
        if (error) {
            console.warn("No se pudo reenviar el correo", error);
            estado(/rate limit|seconds/i.test(error.message)
                ? "Espera un momento antes de pedir otro correo."
                : "No se pudo reenviar el correo. Inténtalo en unos minutos.", "error");
            return;
        }
        estado("Te enviamos un nuevo correo. Usa el enlace más reciente.", "success");
    });
})();
