# Fitocien: propuesta de portada comercial
## Alcance
Esta rama prepara una nueva entrada pública ligera manteniendo la dirección indexada, el título y descripción previos, las páginas interiores y el archivo de verificación de Google. No cambia la rama main ni el despliegue.
- Portada estática: sin Firebase, Supabase, motor de operaciones, ni acceso de administración. Las plataformas comerciales actuales conservan sus propias funciones, precios, música, pedidos, fotos y control de promotores.
- Las fotografías de referencia se leen del JSON público del catálogo; si falla se mantienen las dos fotos de referencia existentes. No se presenta stock, precio, ni se copia o escribe inventario.
- La biblioteca permite búsqueda por nombre o términos y filtros por función.
- Se reutiliza referidos.js del catálogo; se conservan los parámetros ruta/asesor/aliado exclusivamente en los enlaces hacia páginas públicas históricas, sin confundirlos con ref.
- Los módulos de DMD técnico, rutas/cobros, laboratorio y Máster administrativo no se enlazan desde la portada pública. Los accesos internos conservan su comportamiento previo. El enlace futuro de regreso a Fitocien en plataformas públicas no debe apuntar al Máster administrativo.
- Se mantiene el enlace público a aliados y clientes tal y como estaba; sus controles de acceso, así como las reglas de Firebase de las páginas históricas, necesitan auditoría aparte. No se presume que ocultar enlaces proteja funciones privadas.
- Sitemap del mismo proyecto preparado; no se ha enviado a Search Console.
## Verificación
Sintaxis JavaScript comprobada con Node y estructura HTML/XML comprobada con lxml. Pruebas de lógica aislada de búsqueda, filtros, propagación de referencias activas e inactivas, parámetros históricos y lectura de fotos con recuperación ante fallo usando una copia del JSON público. Verificación de enlaces principales y ausencia de SDK de base de datos en la nueva portada. No se pudieron ejecutar las pruebas de Chromium en el entorno local (binario no instalado).
## Antes de publicar
Realizar prueba visual en teléfono y escritorio, pruebas funcionales en GitHub Pages de enlaces, fotos y atribución con código de prueba, revisar impacto del service worker previo y confirmar con el titular la versión de prelanzamiento. No integrar, migrar ni alterar datos, fórmulas, comisiones o precios en esta fase. Validar URL principal en Search Console después de aprobación.
