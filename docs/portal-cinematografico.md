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

## Biblioteca y crecimiento modular (acuerdo de trabajo)
- Catálogos es una familia de la biblioteca: Perfumería (referencias y barra exclusiva), Fitocosmética, Alimentos y Variedades/FitoCuotas. Servicios y formación se presentan aparte; alianzas comerciales incluye promotores y proveedores.
- La perfumería conserva exactamente sus repositorios, música, fotografías, métodos de cálculo y Máster. Las futuras categorías no necesitan una barra de concentración.
- Siguiente módulo: evolucionar el creador de rubros actual hacia un creador de catálogos privados en borrador, que permita asociar productos existentes por ID desde el almacén multirrubro, productos terminados del laboratorio y ofertas de proveedores. Un producto puede publicarse en varios catálogos sin duplicar el stock.
- Propuesta técnica: un motor compartido con datos públicos aprobados, rutas estables por catálogo, fichas de imágenes livianas y enlace de retorno al portal. Autenticación y autorización de publicación en servidor; nunca publicar costos internos, fórmulas, cobros, claves o datos personales.
- Separar el inventario físico (propio), la disponibilidad garantizada por proveedor y los anuncios pagados. El flujo anterior de aprobación de proveedores asigna de forma fija 20 unidades; no transportar ese valor como existencia real. Validar disponibilidad, modalidad, aprobación y vencimiento. Confirmar pago antes de registrar ingresos o comisiones y no duplicarlos.
- Mantener sin modificar los planes vigentes de publicidad, márgenes, fórmulas y porcentajes; no migrar datos todavía. Unificar lo necesario sin convertir cada catálogo en una aplicación o proyecto de base de datos adicional.
- El futuro botón de regreso lleva hacia la portada pública, conserva los Máster existentes y abre otra pestaña cuando convenga preservar operaciones activas. El portal público no enlaza herramientas privadas.
