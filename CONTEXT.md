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

## Arquitectura actual (wizard integrado)

Los tres pasos comparten estado mediante **React Context** (`PlanContext`). El flujo es secuencial y conectado: cada paso alimenta al siguiente a través del contexto global.

```
Paso 1  DistritoSelector     "¿Dónde compro?"
        sueldo + ratio + m² + inicial + tasa  ─►  prestamo, precioObjetivo  ─►
        lista de distritos dentro de alcance (selección opcional)
                                        │
                                        ▼
Paso 2  DescuentoEtapas       "¿Cómo compro barato?"
        precioObjetivo (del paso 1)  ─►  descuento por etapa de obra
        ─►  precioConDescuento (se recalcula reactivamente si cambia precioObjetivo)
                                        │
                                        ▼
Paso 3  EstructuraPago        "¿Cómo pago lo menos posible?"
        precioConDescuento ?? precioObjetivo  ─►  tasa + inicial + plazo
        + Bono Buen Pagador + costos de cierre + prepagos  ─►  cuota, costo total
```

### Layout de 3 columnas

```
┌──────────────┐  ┌──────────────────────┐  ┌──────────────┐
│ ContextPanel │  │   Herramienta activa │  │ AdvisorPanel │
│ (220px)      │  │   + StepFooter       │  │ (260px)      │
│              │  │   (1fr)              │  │              │
└──────────────┘  └──────────────────────┘  └──────────────┘
```

- **ContextPanel** (izquierda): vacío en Paso 1; muestra decisiones previas en Pasos 2 y 3.
- **Herramienta** (centro): el componente del paso activo + navegación prev/next.
- **AdvisorPanel** (derecha): explica el paso, variables clave y consejo contextual.
- En tablet (≤1023px): 2 columnas, ContextPanel ocupa fila completa.
- En móvil (≤767px): 1 columna, paneles colapsables como `<details>`.

## Componentes

| Archivo | Rol |
|---|---|
| `src/context/PlanContext.jsx` | Estado global compartido entre los 3 pasos |
| `src/data/advisorContent.js` | Textos del asesor por paso (qué hace, variables, consejo) |
| `src/components/Wizard.jsx` | Orquestador: gestiona `activeStep` y `completedSteps` |
| `src/components/WizardLayout.jsx` | Grid de 3 columnas con slots |
| `src/components/StepperNav.jsx` | Barra de progreso visual con nodos terracota |
| `src/components/ContextPanel.jsx` | Panel izquierdo de decisiones previas |
| `src/components/AdvisorPanel.jsx` | Panel derecho con asesoría contextual |
| `src/components/StepFooter.jsx` | Botones Anterior/Siguiente + toast advisory |
| `src/components/DistritoSelector.jsx` | Paso 1: capacidad de compra y selección de distrito |
| `src/components/DescuentoEtapas.jsx` | Paso 2: descuento por etapa de obra |
| `src/components/EstructuraPago.jsx` | Paso 3: estructura de pago, BBP, amortización |
| `src/App.jsx` | Raíz: dark mode toggle, imagen de fondo, PlanProvider |

## Diseño visual

- **Paleta:** terracota `#B86B4A`, verde bosque `#2D5A2A`, crema cálida `#FAF8F4`, oro cálido `#C4963A`.
- **Fondo:** imagen de condominio moderno (`src/assets/hero-condo.png`, generada con Higgsfield Recraft 4.1) como capa `position: fixed; z-index: -1` — estática mientras el contenido scrollea.
- **Surfaces semi-transparentes:** cards y paneles con 88% de opacidad para que la imagen se vea a través.
- **Dark mode:** botón ☾/☀ en el hero; aplica clase `html.dark`; persiste en `localStorage`; suprime la imagen de fondo.
- **Hero:** overlay degradado terracota→verde oscuro para legibilidad del texto sobre la imagen.

## Constantes que querrás revisar al mantener

En `EstructuraPago.jsx`: `TEA_MV`, `TEA_TRAD`, `COSTO_CIERRE`, `TECHO_MV`, la tabla de `calcBBP`.
En `DistritoSelector.jsx`: `TEA_REFERENCIAL`, `DISTRITOS`.
En `DescuentoEtapas.jsx`: `ETAPAS`.

## Cómo correr y publicar

```bash
npm install
npm run dev        # desarrollo local (http://localhost:5173/inmo-plan/)
npm run build      # genera dist/
```

**Deploy manual a GitHub Pages** (el script `npm run deploy` falla en Windows por `ENAMETOOLONG`):
```bash
# Construir
npm run build
# Copiar dist/ a un directorio temporal fuera del repo
# Init git orphan, commit, push a rama gh-pages del repo
# Ver historial de commits para el proceso exacto
```

**URL pública:** https://luissimonO.github.io/inmo-plan/

GitHub Pages: en `vite.config.js`, `base` debe ser `"/inmo-plan/"` — ya configurado.

## Hoja de ruta sugerida (próximos pasos)

1. **Pasos faltantes del caso original** (aún no construidos):
   - *Cómo juntar la cuota inicial* (ahorro + CTS + hasta 25% AFP), con metas y plazos.
   - *Due diligence de la preventa* (inmobiliaria con proyectos entregados, terreno en SUNARP sin cargas, contrato con penalidad por atraso, partida independizada).
2. **Datos en vivo / editables:** mover las constantes a un `data/` editable o fetch de fuente oficial.
3. **Persistencia y export:** guardar el escenario del usuario (localStorage) y exportar un resumen del plan (PDF).
4. **Más distritos:** ampliar `DISTRITOS` (emergentes: Breña, Cercado, San Miguel norte).
5. **Deploy script Windows:** reemplazar `gh-pages` por un script PowerShell que evite `ENAMETOOLONG`.

## Límites (mantener visibles en la app)

Estas herramientas entregan marcos, cálculos y criterio referencial. **No sustituyen** asesoría legal (abogado/notario), tributaria (contador) ni de crédito (banco/asesor) en Perú. Las cifras son volátiles: verificar en **SBS, Fondo MiVivienda, SUNARP, SUNAT y MEF** antes de decidir.

---
*Origen: sesión de asesoría con el sistema "Asesor Inmobiliario Perú". Datos verificados vía búsqueda web (Urbania, El Peruano, Gestión, La República, Fondo MiVivienda) a junio 2026. Rediseño wizard: junio 2026.*
