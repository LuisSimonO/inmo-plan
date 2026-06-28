# Spec: inmo-plan — Rediseño wizard de compra

**Fecha:** 2026-06-28
**Estado:** aprobado por usuario

---

## 1. Objetivo

Transformar la app de tres secciones de scroll independiente en un **wizard de 3 pasos** con:

- Estado compartido: el precio calculado en Paso 1 fluye a Paso 2 y 3, y el precio post-descuento de Paso 2 fluye a Paso 3.
- Layout de 3 columnas en desktop: contexto (izq.) | herramienta (centro) | asesor (der.).
- Paleta visual que evoca el producto: terracota + verde forestal + crema cálida.
- Selección activa de distrito (Paso 1) y etapa (Paso 2) que alimentan los cálculos siguientes.
- Panel asesor contextual permanente en cada paso.

## 2. Fuera de alcance (este spec)

- Pasos adicionales: plan de ahorro de cuota inicial, due diligence de preventa.
- Persistencia localStorage / export PDF.
- Datos dinámicos desde API externa.
- Más distritos / generalización a otras ciudades.

---

## 3. Estado compartido

### 3.1 Estructura del plan state

```js
const initialPlan = {
  // Paso 1 — inputs
  sueldo: 9000,
  ratio: 28,
  m2: 70,
  // Paso 1 — selección y resultados
  distritoIndex: null,      // índice en DISTRITOS, o null
  prestamo: null,
  precioObjetivo: null,     // precio total del distrito seleccionado (o estimado sin selección)
  cuota: null,
  tasaPaso1: "TR",          // "MV" | "TR" — toggle en Paso 1 para ver capacidad con MiVivienda
  // Paso 2 — selección y resultados
  etapaIndex: null,         // índice en ETAPAS, o null
  descuentoPct: null,       // mid-range del rango de la etapa elegida
  precioConDescuento: null, // precioObjetivo * (1 - descuentoPct/100)
  // Paso 3 — inputs propios
  inicial: 20,
  plazo: 20,
  prepago: 0,
  verde: false,
  modo: "MV",               // "MV" | "TR"
};
```

### 3.2 Implementación

- Archivo nuevo: `src/context/PlanContext.jsx`
  - Exporta `PlanContext` y hook `usePlan()`
  - `usePlan()` devuelve `{ plan, updatePlan }` donde `updatePlan(patch)` hace merge shallow
- `App.jsx` envuelve el árbol con `<PlanContext.Provider>`
- Ningún componente mantiene estado propio para valores que pertenecen al plan; sí pueden tener estado local de UI (hover, collapsed, etc.)

```jsx
// src/context/PlanContext.jsx
export const PlanContext = createContext(null);

export function PlanProvider({ children }) {
  const [plan, setPlan] = useState(initialPlan);
  const updatePlan = useCallback((patch) => setPlan(p => ({ ...p, ...patch })), []);
  return <PlanContext.Provider value={{ plan, updatePlan }}>{children}</PlanContext.Provider>;
}

export function usePlan() {
  return useContext(PlanContext);
}
```

### 3.3 Cascada de precios

La cadena de precios que fluye entre pasos debe estar siempre definida (nunca `null` cuando un paso posterior la necesita). Reglas:

| Situación | Valor de `precioObjetivo` |
|---|---|
| Sliders de Paso 1 cambian (sin distrito seleccionado) | `prestamo / (1 - plan.inicial / 100)` — capacidad estimada |
| Usuario selecciona un distrito | `DISTRITOS[i].p * plan.m2` — precio real del distrito |
| Usuario deselecciona el distrito | vuelve a capacidad estimada |

DistritoSelector llama `updatePlan({ prestamo, precioObjetivo, cuota })` dentro de su `useMemo` (o en un `useEffect` reactivo a los sliders), para que el contexto siempre refleje el valor actual aunque el usuario no haya elegido distrito.

`precioBase` en DescuentoEtapas = `plan.precioObjetivo` (ya siempre definido desde Paso 1).

`precioBase` en EstructuraPago = `plan.precioConDescuento ?? plan.precioObjetivo` (usa el post-descuento si existe, si no el objetivo directo).

---

## 4. Arquitectura de componentes

```
App.jsx
└── PlanProvider
    └── Wizard.jsx                     (nuevo) — gestiona activeStep (1|2|3)
        ├── StepperNav.jsx             (nuevo) — indicador de progreso
        ├── WizardLayout.jsx           (nuevo) — grid 3 columnas
        │   ├── ContextPanel.jsx       (nuevo) — columna izquierda, pasos 2+3
        │   ├── paso activo:
        │   │   ├── DistritoSelector.jsx   (modificado)
        │   │   ├── DescuentoEtapas.jsx    (modificado)
        │   │   └── EstructuraPago.jsx     (modificado)
        │   └── AdvisorPanel.jsx       (nuevo) — columna derecha, siempre visible
        └── StepFooter.jsx             (nuevo) — botones anterior / siguiente
```

---

## 5. Layout y breakpoints

### 5.1 Grid

El `max-width` de la app sube de `760px` a `1200px`.

```
Desktop ≥ 1024px:   [220px contexto] [1fr herramienta] [260px asesor]
Tablet 768–1023px:  [1fr herramienta] [240px asesor]
                    (ContextPanel como banner colapsable arriba de la herramienta)
Mobile < 768px:     [1fr]
                    (StepperNav compacto, ContextPanel accordion, AdvisorPanel accordion)
```

### 5.2 Reglas CSS del grid

```css
.wizard-layout {
  display: grid;
  grid-template-columns: 220px 1fr 260px;
  gap: 24px;
  align-items: start;
}
@media (max-width: 1023px) {
  .wizard-layout { grid-template-columns: 1fr 240px; }
  .context-panel { display: none; } /* se mueve a banner */
}
@media (max-width: 767px) {
  .wizard-layout { grid-template-columns: 1fr; }
}
```

---

## 6. StepperNav

Barra horizontal entre el hero y el wizard.

### 6.1 Estados de nodo

| Estado | Visual |
|---|---|
| `pending` | Círculo gris, número interior |
| `active` | Círculo con borde terracota 2px, número en negrita, label en negrita |
| `completed` | Círculo terracota relleno, checkmark interior, clickable |

### 6.2 Comportamiento

- Los nodos `completed` son clickeables → navegan directamente a ese paso.
- Un paso se marca `completed` cuando el usuario presiona "Siguiente" (no se requiere selección de distrito/etapa para avanzar).
- La línea de progreso entre nodos se colorea terracota hasta el nodo activo.

### 6.3 Props

```jsx
<StepperNav
  activeStep={activeStep}        // 1 | 2 | 3
  completedSteps={completedSteps} // Set<number>
  onStepClick={handleStepClick}
  labels={["Distrito", "Descuento", "Pago"]}
/>
```

---

## 7. ContextPanel (columna izquierda)

Visible solo en Pasos 2 y 3. En tablet/mobile se convierte en accordion colapsable.

### 7.1 Contenido en Paso 2

```
Tu perfil
─────────────────
Sueldo      S/9,000
Cuota/ing.  28%
Metros      70 m²

Préstamo estimado
S/xxx,xxx

Distrito elegido
[Nombre]         ← si distritoIndex !== null
S/xxx,xxx
─ ─ ─ ─ ─ ─ ─ ─
Sin selección:
Precio objetivo
S/xxx,xxx
```

### 7.2 Contenido en Paso 3

```
[Todo lo de Paso 2, más:]

Etapa elegida
[Nombre etapa]    ← si etapaIndex !== null
Descuento ~10%
Precio S/xxx,xxx
─ ─ ─ ─ ─ ─ ─ ─
Sin selección:
Sin descuento aplicado
Precio S/xxx,xxx
```

### 7.3 Indicador de "sin selección"

Si `distritoIndex === null` en Paso 2 (o `etapaIndex === null` en Paso 3), mostrar un badge suave: "Selecciona para precisar" en vez de datos vacíos.

---

## 8. AdvisorPanel (columna derecha)

Visible los 3 pasos. En mobile, accordion colapsable (cerrado por defecto) con título "Consejos del asesor".

### 8.1 Estructura

```
┌────────────────────────┐
│ ¿Qué hace este paso?   │  — 2-3 líneas
│                        │
│ Variables clave        │  — lista: nombre + frase de qué cambia
│  · Sueldo: …           │
│  · Ratio: …            │
│                        │
│ ┌──────────────────┐   │
│ │ Consejo          │   │  — fondo acento suave
│ │ [tip contextual] │   │
│ └──────────────────┘   │
└────────────────────────┘
```

### 8.2 Contenido

Definido en `src/data/advisorContent.js`:

```js
export const advisorContent = {
  step1: {
    que: "Calcula cuánto puedes pedir prestado según tu ingreso y qué distritos entran en ese rango.",
    variables: [
      { nombre: "Sueldo mensual", detalle: "Base del cálculo. Cada S/500 adicionales amplían el alcance ~S/30k en precio." },
      { nombre: "Cuota / ingreso", detalle: "Ratio prudente: 25–28%. Subir a 30% aumenta el préstamo pero reduce tu colchón mensual." },
      { nombre: "Metros buscados", detalle: "El precio total = precio/m² × metros. Bajar a 60m² puede abrir un distrito fuera de rango." },
    ],
    consejo: (plan) => plan.tasaPaso1 === "MV"
      ? "Con MiVivienda (TREA 4%) tu capacidad sube notablemente. Compárala con la tasa tradicional."
      : "Activa el toggle MiVivienda para ver cómo sube tu alcance si calificas al crédito preferencial.",
  },
  step2: {
    que: "Muestra el ahorro real según en qué etapa de obra compras. A más descuento, mayor espera y riesgo.",
    variables: [
      { nombre: "Precio de referencia", detalle: "Ajústalo al precio del distrito que elegiste en el paso anterior." },
      { nombre: "Etapa elegida", detalle: "Selecciona la que mejor equilibra descuento y riesgo para tu situación." },
    ],
    consejo: (_plan) => "Comprar en pozo da el mayor descuento, pero exige verificar en SUNARP que el terreno no tenga cargas antes de firmar.",
  },
  step3: {
    que: "Calcula cuánto efectivo necesitas el día del cierre, cuál será tu cuota y cuánto pagarás en total.",
    variables: [
      { nombre: "Cuota inicial", detalle: "Más inicial = menos deuda = menos intereses. Cada 5% adicional ahorra decenas de miles en intereses." },
      { nombre: "Plazo", detalle: "A 15 años la cuota sube pero el interés total cae casi a la mitad vs. 25 años." },
      { nombre: "Prepago anual", detalle: "Incluso S/5,000/año puede acortar el crédito 4–5 años." },
      { nombre: "MiVivienda vs Tradicional", detalle: "La TREA 4% (si vigente y calificas) ahorra más que cualquier otra palanca." },
    ],
    consejo: (plan) => {
      if (plan.modo === "MV" && plan.precioObjetivo > 367600)
        return "El BBP no aplica sobre S/367,600. Ajustar el precio o negociar más descuento en Paso 2 puede activarlo.";
      if (plan.modo === "MV" && plan.precioObjetivo <= 367600)
        return "El Bono del Buen Pagador reduce tu deuda sin costo. Mantén el precio bajo S/367,600 para conservarlo.";
      return "MiVivienda TREA 4% ahorra más que cualquier otra palanca. Si calificas, es la primera decisión que tomar.";
    },
  },
};
```

---

## 9. Selección de tarjetas

### 9.1 DistritoSelector — selección de distrito

- Clic en tarjeta → `updatePlan({ distritoIndex: i, precioObjetivo: d.p * plan.m2 })`
- Clic en la misma tarjeta seleccionada → deselecciona (`distritoIndex: null`)
- Visual seleccionado: borde terracota 2px, checkmark (✓) en card-head, fondo `var(--accent-bg)`
- El precio que fluye a Paso 2 es `precioObjetivo`; si `distritoIndex === null`, fluye el precio objetivo calculado por capacidad

### 9.0 Sliders de precio en Paso 2 y Paso 3 — eliminados

Actualmente DescuentoEtapas y EstructuraPago tienen cada uno un slider de precio local (`useState(360000)`). Con el contexto compartido esos sliders dejan de tener sentido: el precio viene de Paso 1. Se eliminan. En su lugar, cada componente muestra el precio recibido como dato de solo lectura en el área de métricas, con un link "← Cambia el distrito en Paso 1" si el usuario quiere modificarlo.

### 9.2 DescuentoEtapas — selección de etapa

- Clic en tarjeta → calcula `descuentoPct = (e.dmin + e.dmax) / 2`, luego `precioConDescuento = precioBase * (1 - descuentoPct / 100)`
- `updatePlan({ etapaIndex: i, descuentoPct, precioConDescuento })`
- Clic en la misma tarjeta → deselecciona
- Visual seleccionado: mismo esquema que distritos
- El precio que fluye a Paso 3 es `precioConDescuento`; si `etapaIndex === null`, fluye `precioBase` sin descuento

---

## 10. Mejoras de cálculo y consistencia

### 10.1 Toggle MiVivienda en Paso 1 (F4)

DistritoSelector añade un toggle compacto debajo de los sliders:
- "Calcular con MiVivienda (4%)" / "Tradicional (7.9%)"
- Cambia la TEA usada para calcular el préstamo → los badges dentro/fuera de rango se recalculan
- Actualiza `plan.tasaPaso1` (no afecta `plan.modo` de Paso 3, son independientes)

### 10.2 Inicial coherente entre pasos (F5)

- DistritoSelector calcula inmueble objetivo como `prestamo / (1 - plan.inicial / 100)` en lugar del 15% hardcodeado
- Si `plan.inicial` cambia en Paso 3, el usuario debe volver al Paso 1 para ver el impacto (no recalcular automáticamente hacia atrás para evitar confusión)

### 10.3 Alerta BBP temprana en Paso 1 (F6)

Si `precioObjetivo > 367_600`, mostrar bajo las métricas:

```
ℹ Con este precio objetivo el BBP convencional no aplica (techo S/367,600).
  Lo verás detallado en el Paso 3.
```

Badge estilo `info` (fondo dorado suave, `--gold-bg`).

---

## 11. Alertas separadas en Paso 3 (U3)

```jsx
// En lugar de un solo bloque mezclado:
const avisosWarn = r.avisos.filter(a => a.startsWith("⚠"));
const avisosOk   = r.avisos.filter(a => a.startsWith("✓"));

{avisosWarn.length > 0 && (
  <div className="alert alert-warn">{avisosWarn.map(...)}</div>
)}
{avisosOk.length > 0 && (
  <div className="alert alert-ok">{avisosOk.map(...)}</div>
)}
```

---

## 12. StepFooter

Barra al pie de la herramienta activa (dentro del wizard, no de la página).

| Paso | Botón izquierdo | Botón derecho |
|---|---|---|
| 1 | — | "Siguiente →" |
| 2 | "← Anterior" | "Siguiente →" |
| 3 | "← Anterior" | — |

- "Siguiente" marca el paso actual como `completed` y avanza `activeStep`
- Si no hay selección de distrito/etapa, "Siguiente" avanza igualmente pero muestra un toast/aviso suave: "Selecciona un distrito para un cálculo más preciso en los pasos siguientes"
- El aviso suave desaparece solo tras 3 segundos

---

## 13. Leyendas de escala (U4)

En DistritoSelector, debajo de cada fila de dots:

```jsx
<div className="row">
  <span>Seguridad/orden</span>
  <span title={`${d.seg}/5`}>{dots(d.seg)}</span>
</div>
```

Atributo `title` HTML como tooltip nativo para MVP. Añadir una leyenda estática una vez debajo del grid de tarjetas: "● = mayor puntuación en escala 1–5".

---

## 14. Paleta de colores (styles.css completa)

```css
:root {
  --bg: #FAF8F4;
  --surface: #FDFCF9;
  --surface-2: #F0EDE5;
  --text: #2A2825;
  --muted: #6B6862;
  --hint: #9A9690;
  --border: rgba(42,40,37,.11);
  --border-2: rgba(42,40,37,.22);
  /* Terracota — acento principal */
  --accent: #B86B4A;
  --accent-bg: #F5EAE4;
  --accent-text: #8A4A2F;
  /* Verde forestal — positivo */
  --ok-bg: #E2EDDF;
  --ok-text: #2D5A2A;
  /* Ámbar cálido — advertencia */
  --warn-bg: #FAF0D8;
  --warn-text: #7A5010;
  /* Dorado — info / premium */
  --gold: #C4963A;
  --gold-bg: #FBF3E0;
  --gold-text: #6B4E10;
  /* Stepper */
  --step-active: var(--accent);
  --step-done: var(--accent);
  --step-pending: #C8C4BC;
  --radius: 14px;
  --radius-sm: 9px;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #1C1A18;
    --surface: #252320;
    --surface-2: #2E2B28;
    --text: #EBE9E3;
    --muted: #A8A49C;
    --hint: #7A7670;
    --border: rgba(255,255,255,.12);
    --border-2: rgba(255,255,255,.24);
    --accent: #D4855E;
    --accent-bg: #3A2218;
    --accent-text: #E8A882;
    --ok-bg: #1A3A18;
    --ok-text: #8EC48A;
    --warn-bg: #3A2A08;
    --warn-text: #E8C070;
    --gold: #D4A84A;
    --gold-bg: #2A2008;
    --gold-text: #E8C880;
    --step-pending: #4A4640;
  }
}
```

---

## 15. Archivos nuevos / modificados

| Acción | Archivo | Descripción |
|---|---|---|
| Nuevo | `src/context/PlanContext.jsx` | Estado compartido del plan |
| Nuevo | `src/components/Wizard.jsx` | Gestiona `activeStep` y `completedSteps` |
| Nuevo | `src/components/StepperNav.jsx` | Barra de progreso 1→2→3 |
| Nuevo | `src/components/WizardLayout.jsx` | Grid 3 columnas |
| Nuevo | `src/components/ContextPanel.jsx` | Panel izquierdo con decisiones previas |
| Nuevo | `src/components/AdvisorPanel.jsx` | Panel derecho asesor |
| Nuevo | `src/components/StepFooter.jsx` | Botones anterior/siguiente |
| Nuevo | `src/data/advisorContent.js` | Contenido del asesor por paso |
| Modificado | `src/components/DistritoSelector.jsx` | Selección de tarjeta, toggle tasa, leer plan |
| Modificado | `src/components/DescuentoEtapas.jsx` | Selección de tarjeta, leer precio del plan |
| Modificado | `src/components/EstructuraPago.jsx` | Leer precio post-descuento, alertas separadas |
| Modificado | `src/App.jsx` | Envolver con PlanProvider, reemplazar scroll por Wizard |
| Modificado | `src/styles.css` | Nueva paleta completa + estilos wizard/layout |

---

## 16. Notas de implementación

- No usar librería de estado externa (Zustand, Redux). El `PlanContext` con `useState` es suficiente para este tamaño.
- El toast del StepFooter se puede implementar con un `useState` local en `StepFooter.jsx` + `useEffect` de 3 segundos; no necesita librería de toast.
- La animación de transición entre pasos (slide o fade) es opcional y queda fuera de este spec. Si se añade, usar CSS transitions simples, sin librería de animación.
- El accordion de ContextPanel/AdvisorPanel en mobile se implementa con `<details>/<summary>` HTML nativo, sin JS adicional.
