/* Soporte: completa nombre y correo si hay sesión iniciada y acepta ?codigo= en la URL. */
(function () {
    "use strict";

    try {
        const ref = new URL(window.OPTICA_CONFIG.supabaseUrl).hostname.split(".")[0];
        const sesion = JSON.parse(window.localStorage.getItem(`sb-${ref}-auth-token`) || "null");
        const usuario = sesion && sesion.user;
        if (usuario) {
            document.getElementById("sopCorreo").value = usuario.email || "";
            document.getElementById("sopNombre").value = (usuario.user_metadata && usuario.user_metadata.nombre) || "";
        }
    } catch (error) {
        /* sin sesión */
    }
    const codigo = new URLSearchParams(window.location.search).get("codigo");
    if (codigo) {
        document.getElementById("sopCodigo").value = codigo.toUpperCase();
        document.getElementById("sopAsunto").value = "PEDIDO";
    }
})();
