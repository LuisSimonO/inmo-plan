# Context — inmo-plan

> Punto de entrada del proyecto. Léelo primero. Explica el caso que originó estas herramientas, los datos en que se basan, qué hace cada herramienta y cómo se relacionan. El objetivo es construir, con Claude Code, una herramienta web completa de planificación de compra de inmueble en Lima y publicarla en GitHub Pages.

## El caso (de dónde sale esto)

Usuario: **Luis**, vive en Lima. Busca **una casa o departamento como primer hogar para una pareja**. Quiere:

1. Una **zona segura y ordenada**, relativamente cerca de zonas comerciales, colegios y universidades.
2. Como los precios subieron mucho, una **zona óptima en relación precio**.
3. La **forma de compra que dé el mayor descuento**.
4. La **forma de pago que le haga pagar lo menos posible**.

Perfil financiero declarado:
- **Ingreso:** ~S/8,500–10,000 mensuales.
- **Sin presupuesto fijo aún:** está **ahorrando para la cuota inicial**.
- **Financiamiento:** crédito hipotecario.
- **Prioridad:** equilibrio entre precio, seguridad y cercanía (que ninguno falle).
- **Tipo de compra preferido:** **preventa / en planos**.

Conclusión del análisis: el enfoque no parte de un precio fijo, sino de la **capacidad de pago** (ingreso → cuota → préstamo → inmueble objetivo), y de tres palancas de ahorro: **distrito**, **descuento de compra** y **estructura de pago**.

## Datos verificados (2026) en que se basan las herramientas

> ⚠️ Todas estas cifras son **volátiles** (cambian con normativa, tasas y mercado). Verificar en la fuente oficial antes de cualquier decisión. Fecha de captura: **28 de junio de 2026**.

**Precio/m² por distrito (Urbania, abr. 2026):**
- San Miguel S/6,115 · Pueblo Libre S/6,270 · Lince ~S/6,400 · Surquillo S/6,817 · Magdalena S/7,326 · Jesús María S/7,711 (Lima Moderna).
- La Molina ~S/7,200 (Lima Top — el más accesible del segmento premium).
- Promedio Lima Metropolitana ~S/6,886/m².

**Crédito hipotecario:**
- TEA tradicional de mercado ~7.9% (rango citado 8–12% según perfil).
- **Nuevo Crédito MiVivienda:** TREA **promocional 4%** citada hasta 30/06/2026 (confirmar vigencia/renovación). Financia hasta 90%, plazo 5–25 años, cuota inicial mínima 7.5%.
- **Techo de vivienda MiVivienda 2026:** ~**S/464,200** (sobre ese valor no aplica).
- Regla prudente: cuota ≤ 25–30% del ingreso neto.

**Bono del Buen Pagador (D.S. 011-2026-VIVIENDA), por tramo de valor de vivienda:**
- ≤ S/99,600 → S/27,800
- S/99,600 – S/149,200 → S/23,200
- S/149,200 – S/248,300 → S/21,200
- S/248,300 – S/367,600 → S/7,900
- **> S/367,600 → no aplica el BBP convencional**
- **Bono Verde / Sostenible:** montos mayores (hasta ~S/33,700) si la vivienda tiene certificación de ahorro de agua/energía, o si el hogar incluye una persona con discapacidad. (En el código se modela como ~+21% sobre el tramo, aproximado — ajustar a la tabla oficial.)

**Costos de cierre:** ~3–8% del valor (alcabala, notaría, registro SUNARP, tasación, estudio de títulos). En el código se usa 5% como referencia.

**Descuentos:** preventa 8–15%; lista→cierre 5–12%. Plusvalía durante construcción ~10–15%.

**Capacidad de compra estimada (caso Luis):** préstamo ~S/280k–390k → inmueble objetivo ~S/320k–470k.

## Las tres herramientas y cómo se relacionan

El flujo es **secuencial**: cada paso responde una pregunta y alimenta al siguiente. Hoy los componentes son **independientes** (cada uno con su propio estado); el siguiente trabajo de integración es **compartir el "precio objetivo"** entre ellos.

```
Paso 1  DistritoSelector     "¿Dónde compro?"
        Ingreso + ratio + m²  ─►  precio objetivo  ─►  lista de distritos dentro de alcance
                                        │
                                        ▼
Paso 2  DescuentoEtapas       "¿Cómo compro barato?"
        precio objetivo  ─►  descuento por etapa de obra (pozo→entrega) vs. riesgo
                                        │
                                        ▼
Paso 3  EstructuraPago        "¿Cómo pago lo menos posible?"
        precio (ya con descuento)  ─►  tasa (MiVivienda 4% vs 8%) + inicial + plazo
                                       + Bono Buen Pagador (por tramo) + costos de cierre
                                       + prepagos  ─►  efectivo necesario, cuota, costo total
```

### `src/components/DistritoSelector.jsx` — Paso 1
Entradas: sueldo, ratio cuota/ingreso, metros buscados. Calcula préstamo (anualidad a TEA 7.9%, 25a), inmueble objetivo (préstamo / 0.85) y cuota. Cruza el precio total de cada distrito (precio/m² × m²) contra el objetivo y marca "dentro de alcance" / "sobre rango". Datos de distrito embebidos en `DISTRITOS`.

### `src/components/DescuentoEtapas.jsx` — Paso 2
Entrada: precio del depto. Muestra 4 etapas de obra (pozo, construcción, pre-entrega, entrega) con su rango de descuento, ahorro estimado en soles y nivel de riesgo, más una lista de tácticas. Datos en `ETAPAS` y `TACTICAS`.

### `src/components/EstructuraPago.jsx` — Paso 3
Entradas: precio, inicial %, plazo, prepago anual, checkbox vivienda sostenible, toggle MiVivienda/Tradicional. Lógica clave:
- `calcBBP(precio, verde)` — Bono del Buen Pagador por tramo (tabla 2026).
- `amortizar(principal, anual, meses, prepagoAnual)` — tabla de amortización francesa con prepagos a capital anuales; devuelve cuota, intereses totales y meses reales.
- Avisos automáticos: techo MiVivienda, BBP fuera de tramo, cuota sobre 30% del ingreso, efecto del prepago.

### `src/App.jsx`
Orquesta los tres pasos en una página. Contiene la nota de límites (no es asesoría profesional) y el recordatorio de datos volátiles.

## Constantes que querrás revisar al mantener

En `EstructuraPago.jsx`: `TEA_MV`, `TEA_TRAD`, `COSTO_CIERRE`, `TECHO_MV`, la tabla de `calcBBP`.
En `DistritoSelector.jsx`: `TEA_REFERENCIAL`, `DISTRITOS`.
En `DescuentoEtapas.jsx`: `ETAPAS`.

## Hoja de ruta sugerida (para Claude Code)

1. **Estado compartido:** elevar el "precio objetivo" del Paso 1 a un contexto/estado global y precargarlo en Pasos 2 y 3, para que el flujo sea continuo.
2. **Pasos faltantes del caso original** (aún no construidos):
   - *Cómo juntar la cuota inicial* (ahorro + CTS + hasta 25% AFP), con metas y plazos.
   - *Due diligence de la preventa* (inmobiliaria con proyectos entregados, terreno en SUNARP sin cargas, contrato con penalidad por atraso, partida independiente).
3. **Datos en vivo / editables:** mover las constantes a un `data/` editable o a un fetch de fuente oficial, para no hardcodear cifras volátiles.
4. **Persistencia y export:** guardar el escenario del usuario (localStorage) y exportar un resumen del plan (PDF).
5. **Más distritos:** ampliar `DISTRITOS` (emergentes: Breña, Cercado, San Miguel norte) y, si se elige ciudad fuera de Lima, generalizar.

## Cómo correr y publicar

```bash
npm install
npm run dev        # desarrollo local
npm run build      # genera dist/
npm run deploy     # publica dist/ en la rama gh-pages (requiere repo en GitHub)
```

GitHub Pages: en `vite.config.js`, `base` debe ser `"/<nombre-del-repo>/"`. Está puesto en `"/inmo-plan/"` — ajústalo si el repo tiene otro nombre. Tras `npm run deploy`, activar Pages en Settings → Pages → rama `gh-pages`.

## Límites (mantener visibles en la app)

Estas herramientas entregan marcos, cálculos y criterio referencial. **No sustituyen** asesoría legal (abogado/notario), tributaria (contador) ni de crédito (banco/asesor) en Perú. Las cifras son volátiles: verificar en **SBS, Fondo MiVivienda, SUNARP, SUNAT y MEF** antes de decidir.

---
*Origen: sesión de asesoría con el sistema "Asesor Inmobiliario Perú". Datos verificados vía búsqueda web (Urbania, El Peruano, Gestión, La República, Fondo MiVivienda) a junio 2026.*
