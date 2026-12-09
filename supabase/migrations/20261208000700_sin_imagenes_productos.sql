-- Deja el catálogo sin rutas a imágenes locales eliminadas.
update public.productos
set imagen_url = ''
where imagen_url like 'assets/img/productos/%';
