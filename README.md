# Plano de vivienda — anteproyecto

Anteproyecto de una vivienda de una planta con galería, garage y pileta, en un lote de 16,00 x 30,00 m.

## Ver el plano

- **[Inicio](index.html)** — resumen y acceso a todo
- **[Plano general](plano-general.html)** — planta acotada completa (muros, aberturas, cotas, cuadro de superficies)
- **[Recorrido 3D](recorrido-3d.html)** — la casa en 3D para caminarla en primera persona o verla desde arriba; se genera desde la planta del plano general (`node scripts/generar-3d.js` después de tocar muros o aberturas)
- **[Instructivo](instructivo.html)** — criterios de puertas/ventanas, techo, tanque de agua, materiales de muros y observaciones técnicas
- **[Plomería — hoja para el plomero](plomeria.html)** — agua y desagües boca por boca, con alturas, orden de trabajo y reparto de tareas
- **[Electricidad — hoja para el electricista](electricidad.html)** — luces, llaves, tomas y cajas de aire por ambiente, con medidas para marcar
- **[Caños y cajas](canalizacion.html)** — caños del tablero, bajadas por las paredes y materiales para dejar antes del revoque en obra
- **[Cómputo de materiales](computo.html)** — cantidad de ladrillo común, calculada en vivo desde el plano
- **Por ambiente:** [Living-Comedor](ambientes/living-comedor.html) · [Cocina](ambientes/cocina.html) · [Habitación 1 (visitas)](ambientes/habitacion-1.html) · [Habitación 2 (secundaria)](ambientes/habitacion-2.html) · [Habitación 3 (principal)](ambientes/habitacion-3.html) · [Baño, Antebaño y Lavadero](ambientes/bano-lavadero.html) · [Galería](ambientes/galeria.html) · [Garage](ambientes/garage.html)

> Los links de arriba abren los archivos directamente en GitHub. Para navegar el plano como una página web (con estilos y links funcionando), cloná el repo y abrí `index.html` en el navegador, o activá GitHub Pages en este repositorio.

## Estado

Anteproyecto elaborado a partir de un diseño en planilla, sin amoblamiento, cotas a eje de muro. No constituye documentación de obra: faltan planos de instalación sanitaria y eléctrica, planilla de carpintería, cortes, vistas y cálculo estructural, a cargo de un profesional matriculado.

## Dónde vive cada dato

Cada decisión se escribe en un solo lugar y las otras hojas la enlazan o la repiten en resumen. Si cambia, se cambia en la fuente y se revisan las demás. El mapa completo está al final del [índice del instructivo](instructivo.html).

- Alturas, niveles, muros y techo: `instructivo-obra-gruesa.html`
- Aberturas: tabla del `plano-general.html`
- Electricidad: criterios en `instructivo-electrica.html`, posiciones en `electricidad.html`, esquema en `circuitos.html` (el unifilar se arma con `node scripts/unifilar.js`), caños, cajas y bajadas en `canalizacion.html` (se arma con `node scripts/canalizacion.js`)
- Agua y desagües: `plomeria.html`
- Aire acondicionado: `instructivo-aire.html`
- Frente: `instructivo-fachada-norte.html`
- Estado de obra: `obra.html`
- Gastos reales: `gastos.html`; estimado: `computo.html`
- Compra eléctrica (cantidades, precios y notas): `scripts/compra/lista.js`. Las tomas (dobles, simples, llave + toma, módulos e IP44) no se cargan a mano: se cuentan desde las fichas con `scripts/compra/conteo.js`, y `node scripts/revisar.js` avisa si la hoja del electricista o la compra quedaron con otro número. Después de tocarla se corre `node scripts/compra/generar.js`, que rehace el PDF de la lista de compra (`lista-compra-electricidad.pdf`), la sección de compra de `computo.html` y la página "Compra eléctrica" (`scripts/compra/pagina/`). Lo que cambia respecto de la cotización (NUEVO / CAMBIA) se marca en `scripts/compra/pdf-lista.js`; lo ya comprado, según las boletas, en `COMPRADO` de `lista.js`. Los precios salen de una copia del catálogo de Santiago Kohn en `scripts/compra/catalogo/`; para actualizarlos se corren ahí `find.js`, `find2.js` y `pat.js`

## Chequeo del sitio

Antes de hacer un commit conviene correr:

```
node scripts/revisar.js
```

Revisa que no haya links ni imágenes rotas, que el menú sea el mismo en todas las páginas y que los datos clave coincidan entre hojas (por ejemplo, dónde va la condensadora del Living o qué lleva el circuito IUG 3). Si se agrega una decisión nueva que aparece en varias hojas, se suma una regla al final de `scripts/revisar.js`.
