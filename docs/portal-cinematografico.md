# Fitocien: propuesta de portada comercial
## Alcance
Esta rama prepara una nueva entrada pública ligera manteniendo la dirección indexada, el título y descripción previos, las páginas interiores y el archivo de verificación de Google. No cambia la rama main ni el despliegue.
- Portada estática: sin SDK de Firebase o Supabase, motor de operaciones ni acceso de administración. Solo la consulta puntual de enlaces promocionales existentes puede leer Firebase, al solicitar video. Las plataformas comerciales actuales conservan sus propias funciones, precios, música, pedidos, fotos y control de promotores.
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

## Motor propagandístico y explicativo
- Se conservan las páginas anteriores y sus campos de video configurados desde el Máster. En el motor compartido histórico se cambia exclusivamente la reproducción para impedir superposición; no se cambian los repositorios independientes.
- Portada: una selección de presentaciones y un acceso directo «Video explicativo» desde cada tarjeta pública. Los módulos existentes conservan la fuente original de su video; el reproductor central lee únicamente campos explícitamente permitidos de URLs de promoción, mediante GET al pulsar el botón. No lee el estado completo ni escribe en Firebase; no se incluye videoCollectors ni se altera la configuración administrativa.
- Cursos/DMD Academia y proveedores: sección de presentación preparada, con claves independientes en videos-publicos.json. El valor null indica video pendiente; cuando exista, se coloca el enlace HTTPS del video autorizado, preferentemente YouTube. No se inventan ni se sustituyen videos ausentes.
- Todo módulo nuevo público debe incluir su catálogo o página correspondiente, enlace de retorno a Fitocien, título y video explicativo propio: agregar un identificador, opción en selector, botón data-video-module en tarjeta, clave en videoFields (vacía para usar videos-publicos.json) y enlace en dicho JSON. El futuro creador de catálogos deberá generar este espacio por defecto, y el Máster deberá permitir editar ese enlace con publicación autorizada; esa automatización y edición aún no están implementadas.
- YouTube se incrusta solo bajo demanda y en modo de privacidad mejorada; el portal no almacena archivos multimedia ni precarga reproductores. También admite las antiguas fuentes compatibles. Se valida HTTPS, se evita autoplay y se muestra un aviso si falta el enlace.
- Antes del despliegue: comprobar permisos de lectura únicamente de campos de video públicos en Firebase, URLs reales, disponibilidad y reproducción de cada video y el comportamiento móvil. No se han leído los valores reales ni se han probado videos en vivo en esta rama.

- Control de reproducción: en la portada y en el reproductor compartido histórico, el video no se incrusta hasta que la persona lo solicita. Al iniciar otro, detener, salir del área visible (excepto pantalla completa), ocultar la pestaña o navegar, se pausa y libera el reproductor anterior. La portada invalida y cancela las consultas pendientes al cambiar de sección, evitando que reaparezca un video anterior. No hay mezcla simultánea de reproductores administrados en una misma página. No se controla audio de otros repositorios independientes ni pestañas externas abiertas voluntariamente.
- Pruebas aisladas con DOM simulado: exclusión mutua de iframe y video nativo, parada explícita, navegación y ocultamiento, validación de URL, ausencia de reproducción inicial y estabilidad ante re-renderizado del mismo video. Las pruebas reales del navegador, pantalla completa y dispositivos siguen pendientes.

## Plan integral de evolución y protección de lo construido
### Arquitectura de biblioteca
Fitocien es la entrada pública de marca y el punto de retorno. Los repositorios de perfumes, calculadora, DMD Academia, DMD Proyecta360, DMD Proyectainmobiliaria y Rutas y cobros conservan su aplicación, Máster, datos y flujo. El portal utiliza enlaces y catálogos públicos aprobados; no unifica carritos, tablas ni cuentas por defecto.
- Perfumería: catálogo y barra interactiva existentes son la referencia oficial; conservar música, frascos, fotos, precios, concentraciones, referidos y ventas. No se vuelve a usar el configurador histórico como motor oficial porque sus condiciones pueden diferir.
- Formación: acceso directo al catálogo de cursos de DMD Academia y espacio de video de inducción. La comunidad educativa mantiene sus reglas, cuentas y moderación propias.
- Construcción e inmobiliaria: promoción desde la página comercial histórica, con imagen ilustrativa de DMD. Las dos mesas técnicas conservan independencia; no se promocionan sus herramientas administrativas.
- Fitocosmética, alimentos, variedades, FitoCuotas, agencia y proveedores: conservar sus páginas públicas y sus motores promocionales. Evolucionar los catálogos por familia sin copiar toda la barra de perfumes.
- Comunidad general / chat: futura conversación web sin exigir Telegram ni instalar aplicación. Se recomienda chat visitante-operador con bandeja privada, hilo por consulta, conexión cifrada, permisos, protección antispam, consentimiento sobre datos y moderación. WhatsApp permanece como contacto existente hasta que el chat web se implemente, pruebe y tenga operador. No se anuncia un chat inexistente.

### Inventarios y laboratorio
El motor actual tiene cinco colecciones de almacén explícitas: rawMaterials (materias primas), perfumes (esencias/referencias), bottles (envases), multirrubro (productos terminados / variedades) y supplierStock (productos de terceros). También formulas y movementLog. Agrupar visualmente en tres áreas: insumos de fabricación, productos propios y disponibilidad de proveedores; conservar las cinco colecciones como entidades con reglas distintas.
- Compras/ingresos: registrar origen, unidad, lote, costo, fecha y movimiento; no confundir insumos con productos vendibles. Al fabricar, validar existencias y unidades, guardar versión de fórmula y cantidades consumidas, descontar una vez y registrar el lote terminado en el almacén correspondiente. Mantener cálculos constatados por el titular; las pruebas serán sobre copias ficticias y sin migraciones irreversibles.
- Catálogos: publicar identificador, título, foto optimizada, descripción, precio autorizado, modalidad y estado aprobado. Una referencia puede aparecer en múltiples categorías; cada ficha apunta a un único producto y origen. No exportar costos, cantidades internas, fórmulas ni movimientos.
- Proveedores: confirmar oferta y disponibilidad garantizada, distinguir entrega/encargo, caducidad y aprobaciones. La publicación promocional de terceros es independiente de inventario y venta. No simular stock ni ingresos. 
- Comisiones: mantener las reglas y porcentajes que ya existen en cada sistema. Distinguir promotor/comisionista independiente, proveedor, cliente y usuario interno por rol y alcance; no cambiar denominaciones ni porcentajes sin aprobación. Comprobar registro de pago efectivo, referencia, historial y deduplicación antes de cualquier integración contable.

### Datos y permisos
- No se crea ninguna base de datos adicional ahora. Firebase existente queda en su dominio actual; catálogo/calculadora pueden permanecer estáticos; cobros conserva su infraestructura actual. La integración navega por enlaces, no fusiona cuentas.
- Para módulos nuevos decidir según límites, permisos, costes, respaldo y privacidad: reutilizar proyectos cuando el dominio y los accesos lo permitan, separar datos sensibles por dominio cuando convenga. Evitar dispersión de cuentas para eludir cuotas; revisar planes y condiciones vigentes antes de decidir.
- Importante: los siete repositorios activos aparecen como públicos en GitHub. «Privado» en una interfaz no es sinónimo de código o datos privados. Antes del lanzamiento revisar autenticación real, reglas de Firebase/Supabase, control de permisos en servidor, datos estáticos publicados, secretos, y mecanismos de copia/recuperación. El motor histórico escucha el estado unificado; separar proyección pública de datos internos es prioritario. No se han consultado datos reales ni se han cambiado reglas.
- El sitemap contiene páginas comerciales históricas y raíz; meta noindex en operaciones administrativas es higiene SEO, no protección. No redirigir ni eliminar la URL indexada. Probar Search Console tras publicación autorizada.

### Orden de implementación
1. Portada cinematográfica, biblioteca y motor multimedia en borrador; confirmar visual móvil/TV/escritorio.
2. Bucle de navegación: seis solicitudes de cambio independientes en borrador (Fitocien como destino público); revisar pruebas de referencia y navegación. DMD Proyecta360 requiere compilar su fuente React y regenerar docs.
3. Auditar seguridad y publicar la portada solo con autorización; mantener URLs, comprobaciones de Google y copia de reversión de cada rama.
4. Motor de catálogos configurables: esquema público y editor autorizado, versiones, fotos livianas y campo de video por módulo; primer piloto fitocosmética o alimentos.
5. Laboratorio: módulo interno ligero, pruebas unitarias y de inventario con copias de casos reales, y contabilidad/roles verificados; después, publicación controlada de productos terminados.
6. Chat web general: elegir backend, autenticación/bandeja y moderación; ponerlo a disposición tras prueba de seguridad y experiencia.

### Solicitudes de retorno verificadas
- Fraganciasdisponibles-: https://github.com/misaelfuenmayor2021-coder/Fraganciasdisponibles-/pull/1
- Barrainteractivadeperfumes: https://github.com/misaelfuenmayor2021-coder/Barrainteractivadeperfumes/pull/1
- DMD-Academia-Tecnica: https://github.com/misaelfuenmayor2021-coder/DMD-Academia-Tecnica/pull/1
- DMD-Proyectainmobiliaria-: https://github.com/misaelfuenmayor2021-coder/DMD-Proyectainmobiliaria-/pull/1
- Rutas-y-cobros: https://github.com/misaelfuenmayor2021-coder/Rutas-y-cobros/pull/1
- DMD-Proyecta360: https://github.com/misaelfuenmayor2021-coder/DMD-Proyecta360/pull/1 (requiere compilar React y regenerar docs)

Los seis PR están en borrador; se verificó que las respectivas ramas main permanecen sin cambios. No se ha desplegado ninguna de estas mejoras.
