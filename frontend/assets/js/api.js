/*
 * Cliente de datos del frontend con degradación controlada (patrón Fallback):
 *   1) API Jakarta EE detrás del balanceador Nginx  -> /api/...
 *   2) Supabase REST directo con la clave publishable (si la API no existe o no responde)
 *   3) Catálogo estático de respaldo (solo lectura)
 */
(function () {
    "use strict";

    const cfg = window.OPTICA_CONFIG;

    const tablas = {
        citas: "citas_visuales",
        reparaciones: "reparaciones",
        pedidos: "pedidos",
        suscripciones: "suscriptores",
        soporte: "mensajes_soporte"
    };

    /** Token de la sesión iniciada (si hay): vincula pedidos y citas a la cuenta del cliente. */
    function tokenUsuario() {
        try {
            const ref = new URL(cfg.supabaseUrl).hostname.split(".")[0];
            const sesion = JSON.parse(window.localStorage.getItem(`sb-${ref}-auth-token`) || "null");
            if (sesion && sesion.access_token && (!sesion.expires_at || sesion.expires_at * 1000 > Date.now() + 30000)) {
                return sesion.access_token;
            }
        } catch (error) {
            /* sin sesión */
        }
        return null;
    }

    class ApiError extends Error {
        constructor(message, status) {
            super(message);
            this.name = "ApiError";
            this.status = status;
        }
    }

    function conTiempoLimite(url, options) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), cfg.tiempoEsperaMs);
        return fetch(url, Object.assign({}, options, { signal: controller.signal }))
            .finally(() => clearTimeout(timer));
    }

    // La API "no está disponible" cuando no existe (sitio estático), el balanceador
    // no tiene réplicas sanas o la red falla. Los errores de validación (4xx) no se reintentan.
    function apiNoDisponible(status) {
        return status === 404 || status === 405 || status === 501 || status >= 502;
    }

    async function leerError(response) {
        try {
            const body = await response.json();
            return body.error || body.message || `Error ${response.status}`;
        } catch (e) {
            return `Error ${response.status}`;
        }
    }

    function supabaseHeaders(extra) {
        return Object.assign({
            apikey: cfg.supabaseKey,
            Accept: "application/json"
        }, extra || {});
    }

    function validarCatalogo(data) {
        if (!Array.isArray(data)) {
            throw new Error("El catálogo no tiene el formato esperado.");
        }
        return data;
    }

    async function productosDesdeApi() {
        const response = await conTiempoLimite(`${cfg.apiBase}/productos`, {
            headers: { Accept: "application/json" }
        });
        if (!response.ok) {
            throw new ApiError(await leerError(response), response.status);
        }
        const fuente = response.headers.get("X-Fuente-Datos") || "supabase";
        return {
            items: validarCatalogo(await response.json()),
            fuente: fuente === "respaldo" ? "respaldo" : "api",
            detalle: fuente,
            instancia: response.headers.get("X-Instancia") || ""
        };
    }

    async function productosDesdeSupabase() {
        const url = `${cfg.supabaseUrl}/rest/v1/catalogo_publico?select=*&order=id.asc`;
        const response = await conTiempoLimite(url, { headers: supabaseHeaders() });
        if (!response.ok) {
            throw new ApiError(await leerError(response), response.status);
        }
        return { items: validarCatalogo(await response.json()), fuente: "supabase", detalle: "supabase-directo", instancia: "" };
    }

    async function productosDeRespaldo() {
        const response = await fetch(cfg.respaldoCatalogo, { headers: { Accept: "application/json" } });
        if (!response.ok) {
            throw new ApiError("No se pudo leer el catálogo de respaldo.", response.status);
        }
        return { items: validarCatalogo(await response.json()), fuente: "respaldo", detalle: "respaldo-estatico", instancia: "" };
    }

    async function getProductos() {
        const intentos = [productosDesdeApi, productosDesdeSupabase, productosDeRespaldo];
        let ultimoError = null;
        for (const intento of intentos) {
            try {
                return await intento();
            } catch (error) {
                ultimoError = error;
                console.warn(`[catálogo] ${intento.name} falló, se usa la siguiente fuente.`, error.message);
            }
        }
        throw ultimoError;
    }

    async function insertarEnSupabase(tipo, datos) {
        const tabla = tablas[tipo];
        const response = await conTiempoLimite(`${cfg.supabaseUrl}/rest/v1/${tabla}`, {
            method: "POST",
            headers: supabaseHeaders(Object.assign(
                { "Content-Type": "application/json", Prefer: "return=minimal" },
                tokenUsuario() ? { Authorization: `Bearer ${tokenUsuario()}` } : {})),
            body: JSON.stringify(datos)
        });
        // 409 en suscripciones = el correo ya estaba registrado: se considera éxito.
        if (response.ok || (tipo === "suscripciones" && response.status === 409)) {
            return { ok: true, fuente: "supabase" };
        }
        throw new ApiError(await leerError(response), response.status);
    }

    async function enviar(tipo, datos) {
        if (!tablas[tipo]) {
            throw new Error(`Tipo de solicitud desconocido: ${tipo}`);
        }
        let response;
        try {
            response = await conTiempoLimite(`${cfg.apiBase}/${tipo}`, {
                method: "POST",
                headers: Object.assign({ "Content-Type": "application/json", Accept: "application/json" },
                    tokenUsuario() ? { Authorization: `Bearer ${tokenUsuario()}` } : {}),
                body: JSON.stringify(datos)
            });
        } catch (error) {
            console.warn("[api] sin respuesta de la API, se envía directo a Supabase.", error.message);
            return insertarEnSupabase(tipo, datos);
        }
        if (response.ok) {
            // Solo se confía en una respuesta real de la API ({"ok": true}). Un servidor estático
            // (Live Server, GitHub Pages) podría responder 200 sin guardar nada.
            const cuerpo = await response.json().catch(() => null);
            if (cuerpo && cuerpo.ok === true) {
                return Object.assign({ fuente: "api" }, cuerpo);
            }
            console.warn("[api] la respuesta no proviene de la API, se envía directo a Supabase.");
            return insertarEnSupabase(tipo, datos);
        }
        if (apiNoDisponible(response.status)) {
            console.warn(`[api] respuesta ${response.status}, se envía directo a Supabase.`);
            return insertarEnSupabase(tipo, datos);
        }
        throw new ApiError(await leerError(response), response.status);
    }

    /** Consulta un pedido por su código de seguimiento. Devuelve null si no existe. */
    async function getPedido(codigo) {
        const limpio = String(codigo || "").trim().toUpperCase();
        try {
            const response = await conTiempoLimite(`${cfg.apiBase}/seguimiento/${encodeURIComponent(limpio)}`, {
                headers: { Accept: "application/json" }
            });
            // La cabecera X-Instancia confirma que respondió la API (y no un servidor estático).
            if (response.headers.get("X-Instancia")) {
                if (response.status === 404) {
                    return null;
                }
                if (response.ok) {
                    return response.json();
                }
            }
        } catch (error) {
            console.warn("[api] seguimiento sin API, se consulta Supabase directamente.", error.message);
        }
        const response = await conTiempoLimite(`${cfg.supabaseUrl}/rest/v1/rpc/consultar_pedido`, {
            method: "POST",
            headers: supabaseHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ p_codigo: limpio })
        });
        if (!response.ok) {
            throw new ApiError(await leerError(response), response.status);
        }
        return response.json();
    }

    async function getInfo() {
        const response = await conTiempoLimite(`${cfg.apiBase}/info`, { headers: { Accept: "application/json" } });
        if (!response.ok) {
            throw new ApiError("API no disponible", response.status);
        }
        return response.json();
    }

    window.OpticaApi = { getProductos, enviar, getInfo, getPedido, tokenUsuario, ApiError };
})();
