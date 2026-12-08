/*
 * Configuración pública del frontend.
 * La clave "publishable" de Supabase está diseñada para usarse en el navegador:
 * el acceso a los datos lo controlan las políticas RLS definidas en
 * supabase/migrations. NUNCA coloques aquí la clave secreta ni la contraseña de la BD.
 */
window.OPTICA_CONFIG = Object.freeze({
    apiBase: "api",
    supabaseUrl: "https://zggbjvshrtwizoffwhvo.supabase.co",
    supabaseKey: "sb_publishable__7hV4Jex66GMgVxpdX2hDQ_8O9TM7JS",
    respaldoCatalogo: "assets/data/catalogo-respaldo.json",
    tiempoEsperaMs: 6000
});
