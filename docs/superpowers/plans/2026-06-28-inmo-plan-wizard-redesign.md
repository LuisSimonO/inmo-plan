# inmo-plan Wizard Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform three independent scrolling tools into a connected 3-step wizard with shared state, 3-column layout, new visual palette, and contextual advisor panels.

**Architecture:** `PlanContext` holds all shared state; components read/write via `usePlan()`. `Wizard.jsx` manages `activeStep` and renders one step at a time inside `WizardLayout` (3-column grid: context left | tool center | advisor right).

**Tech Stack:** React 18, Vite 5, CSS custom properties — no new runtime dependencies.

## Global Constraints

- No new npm runtime dependencies
- All styles remain in `src/styles.css` (single CSS file pattern)
- `max-width` changes from 760px → 1200px
- All existing calculation logic (`calcBBP`, `amortizar`) stays functionally unchanged
- Dark mode must work with the new palette
- Spec: `docs/superpowers/specs/2026-06-28-inmo-plan-redesign-design.md`

---

### Task 1: CSS foundation — new palette and card/interaction tokens

**Files:**
- Modify: `src/styles.css`

**Interfaces:**
- Produces: all new CSS custom property names (`--accent`, `--accent-bg`, `--accent-text`, `--ok-*`, `--warn-*`, `--gold-*`, `--step-*`) used by Tasks 4–12

- [ ] **Step 1: Replace `:root` and dark-mode blocks**

In `src/styles.css`, replace the entire `:root { ... }` and `@media (prefers-color-scheme: dark)` blocks with:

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
  --accent: #B86B4A;
  --accent-bg: #F5EAE4;
  --accent-text: #8A4A2F;
  --ok-bg: #E2EDDF;
  --ok-text: #2D5A2A;
  --warn-bg: #FAF0D8;
  --warn-text: #7A5010;
  --gold: #C4963A;
  --gold-bg: #FBF3E0;
  --gold-text: #6B4E10;
  --step-active: #B86B4A;
  --step-done: #B86B4A;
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

- [ ] **Step 2: Update `max-width` and fix references to old `--info-*` variables**

In `.app { ... }` change `max-width: 760px` → `max-width: 1200px`.

Replace every `var(--info-bg)` → `var(--accent-bg)` and `var(--info-text)` → `var(--accent)` in the rest of the file.

Update `.toggle button.active`:
```css
.toggle button.active { border: 2px solid var(--accent); color: var(--accent); font-weight: 500; }
```

- [ ] **Step 3: Append new shared utility classes**

```css
/* Card selection */
.card { cursor: pointer; transition: border-color .15s, box-shadow .15s; }
.card:hover { border-color: var(--accent); }
.card.selected { border: 2px solid var(--accent); background: var(--accent-bg); }
.card-check { color: var(--accent); font-weight: 700; font-size: 14px; margin-left: auto; margin-right: 4px; }

/* Info badge (BBP / informational) */
.info-badge { font-size: 12px; background: var(--gold-bg); color: var(--gold-text);
  border-radius: var(--radius-sm); padding: 8px 12px; margin-bottom: 1rem; }

/* Scale hint below dot/bar indicators */
.scale-hint { font-size: 11px; color: var(--hint); margin: -0.5rem 0 1rem; }

/* Read-only price display in Steps 2 and 3 */
.price-context { display: flex; align-items: baseline; gap: 10px; background: var(--surface-2);
  border-radius: var(--radius-sm); padding: 10px 14px; margin-bottom: 1.25rem; flex-wrap: wrap; }
.price-context-label { font-size: 13px; color: var(--muted); }
.price-context-value { font-size: 18px; font-weight: 500; }
.price-context-source { font-size: 12px; color: var(--muted); }

/* Tasa toggle in Step 1 */
.tasa-toggle { display: flex; gap: 8px; margin: 0 0 1.25rem; }
.tasa-toggle button { flex: 1; padding: 7px; font-size: 13px; background: var(--surface);
  color: var(--text); border: 1px solid var(--border-2); border-radius: var(--radius-sm); cursor: pointer; }
.tasa-toggle button.active { border: 2px solid var(--accent); color: var(--accent); font-weight: 500; }
```

- [ ] **Step 4: Verify**

```bash
npm run dev
```

Open http://localhost:5174/inmo-plan/ — background is warm off-white, active states show terracota (not blue), dark mode works.

- [ ] **Step 5: Commit**

```bash
git add src/styles.css
git commit -m "style: replace blue palette with terracotta/forest-green editorial theme"
```

---

### Task 2: PlanContext — shared state

**Files:**
- Create: `src/context/PlanContext.jsx`

**Interfaces:**
- Produces: `usePlan()` → `{ plan: PlanState, updatePlan: (patch) => void }`
- Produces: `<PlanProvider>` wrapper component

- [ ] **Step 1: Create `src/context/PlanContext.jsx`**

```jsx
import { createContext, useCallback, useContext, useState } from "react";

const initialPlan = {
  // Step 1 inputs
  sueldo: 9000,
  ratio: 28,
  m2: 70,
  inicial: 20,
  tasaPaso1: "TR",          // "MV" | "TR"
  // Step 1 outputs (written reactively by DistritoSelector)
  distritoIndex: null,      // number | null
  distritoNombre: null,     // string | null
  prestamo: null,
  precioObjetivo: null,
  cuota: null,
  // Step 2 outputs
  etapaIndex: null,         // number | null
  etapaNombre: null,        // string | null
  descuentoPct: null,
  precioConDescuento: null,
  // Step 3 inputs
  plazo: 20,
  prepago: 0,
  verde: false,
  modo: "MV",               // "MV" | "TR"
};

const PlanContext = createContext(null);

export function PlanProvider({ children }) {
  const [plan, setPlan] = useState(initialPlan);
  const updatePlan = useCallback(
    (patch) => setPlan((prev) => ({ ...prev, ...patch })),
    []
  );
  return (
    <PlanContext.Provider value={{ plan, updatePlan }}>
      {children}
    </PlanContext.Provider>
  );
}

export function usePlan() {
  return useContext(PlanContext);
}
```

- [ ] **Step 2: Smoke-test the import**

Temporarily add to `src/App.jsx`:
```jsx
import { PlanProvider } from "./context/PlanContext.jsx";
// wrap return in <PlanProvider>...</PlanProvider>
```
Confirm page still loads without console errors. Revert App.jsx after confirming.

- [ ] **Step 3: Commit**

```bash
git add src/context/PlanContext.jsx
git commit -m "feat: add PlanContext shared state for wizard steps"
```

---

### Task 3: Advisor content data

**Files:**
- Create: `src/data/advisorContent.js`

**Interfaces:**
- Produces: `advisorContent.step1 | step2 | step3` each with `{ que: string, variables: [{nombre, detalle}], consejo: (plan) => string }`

- [ ] **Step 1: Create `src/data/advisorContent.js`**

```js
export const advisorContent = {
  step1: {
    que: "Calcula cuánto puedes pedir prestado según tu ingreso y qué distritos entran en ese rango de precio.",
    variables: [
      { nombre: "Sueldo mensual", detalle: "Cada S/500 adicionales amplían el alcance ~S/30k en precio del inmueble." },
      { nombre: "Cuota / ingreso", detalle: "Ratio prudente: 25–28%. Subir a 30% aumenta el préstamo pero reduce tu colchón mensual." },
      { nombre: "Metros buscados", detalle: "Precio total = precio/m² × metros. Bajar 10m² puede abrir un distrito fuera de rango." },
      { nombre: "Cuota inicial", detalle: "Más inicial = menor deuda y menor cuota mensual. También afecta el precio objetivo." },
    ],
    consejo: (plan) =>
      plan.tasaPaso1 === "MV"
        ? "Con MiVivienda (TREA 4%) tu capacidad sube notablemente. Confirma vigencia antes de comprometerte."
        : "Activa el toggle MiVivienda para ver cómo cambia tu alcance si calificas al crédito preferencial.",
  },
  step2: {
    que: "Muestra el ahorro real en soles según la etapa de obra en que compras. A más descuento, mayor espera y riesgo.",
    variables: [
      { nombre: "Etapa elegida", detalle: "Haz clic en una tarjeta para seleccionarla. El precio con descuento fluirá al Paso 3." },
      { nombre: "Riesgo", detalle: "Más barras = más riesgo de atraso. Verifica proyectos entregados de la inmobiliaria." },
    ],
    consejo: (_plan) =>
      "En pozo: verifica en SUNARP que el terreno no tenga hipotecas ni cargas antes de firmar. Pide el número de partida.",
  },
  step3: {
    que: "Calcula cuánto efectivo necesitas el día del cierre, tu cuota mensual y el costo total de la vivienda.",
    variables: [
      { nombre: "Cuota inicial", detalle: "Cada 5% adicional reduce los intereses totales en decenas de miles de soles." },
      { nombre: "Plazo", detalle: "A 15 años la cuota sube ~35% vs 25 años, pero el interés total cae casi a la mitad." },
      { nombre: "Prepago anual", detalle: "Incluso S/5,000/año puede acortar el crédito 4–5 años y ahorrar intereses." },
      { nombre: "MiVivienda vs Tradicional", detalle: "La diferencia entre 4% y 7.9% a 20 años puede superar S/100,000 en intereses." },
    ],
    consejo: (plan) => {
      const precio = plan.precioConDescuento ?? plan.precioObjetivo ?? 0;
      if (plan.modo === "MV" && precio > 464200)
        return "Superas el techo MiVivienda (S/464,200). A este precio solo aplica crédito tradicional. Negocia más descuento en el Paso 2.";
      if (plan.modo === "MV" && precio > 367600)
        return "El BBP convencional no aplica sobre S/367,600. Bajar el precio o el descuento del Paso 2 puede activarlo.";
      if (plan.modo === "MV" && precio <= 367600 && precio > 0)
        return "El Bono del Buen Pagador reduce tu deuda sin costo extra. Mantén el precio bajo S/367,600 para conservarlo.";
      return "MiVivienda TREA 4% puede ahorrar más que cualquier otra palanca. Si calificas, es la primera decisión que tomar.";
    },
  },
};
```

- [ ] **Step 2: Commit**

```bash
git add src/data/advisorContent.js
git commit -m "feat: add advisor content data per wizard step"
```

---

### Task 4: DistritoSelector — plan integration, card selection, MiVivienda toggle

**Files:**
- Modify: `src/components/DistritoSelector.jsx`

**Interfaces:**
- Consumes: `usePlan()` — reads `sueldo, ratio, m2, inicial, tasaPaso1, distritoIndex`
- Produces: writes `{ prestamo, cuota, precioObjetivo, distritoIndex, distritoNombre }` to plan

- [ ] **Step 1: Replace `src/components/DistritoSelector.jsx` completely**

```jsx
import { useEffect, useMemo } from "react";
import { usePlan } from "../context/PlanContext.jsx";

const DISTRITOS = [
  { n: "San Miguel",   p: 6115, seg: 4, cerc: 5, tier: "Lima Moderna", t: "Plaza San Miguel, UNMSM/PUCP cerca, malecón" },
  { n: "Pueblo Libre", p: 6270, seg: 4, cerc: 4, tier: "Lima Moderna", t: "Tranquilo, familiar, museos y universidades" },
  { n: "Lince",        p: 6400, seg: 3, cerc: 5, tier: "Lima Moderna", t: "Muy central, conectividad, en alza" },
  { n: "Surquillo",    p: 6817, seg: 3, cerc: 5, tier: "Lima Moderna", t: "Pegado a Miraflores/San Isidro, precio menor" },
  { n: "La Molina",    p: 7200, seg: 5, cerc: 4, tier: "Lima Top",     t: "Seguro, verde, casas; el más accesible de Lima Top" },
  { n: "Magdalena",    p: 7326, seg: 4, cerc: 4, tier: "Lima Moderna", t: "Revalorización alta (+6.3%), ordenado, costanera" },
  { n: "Jesús María",  p: 7711, seg: 4, cerc: 4, tier: "Lima Moderna", t: "Campo de Marte, céntrico, muy pedido" },
];

const TEA_TRAD = 0.079;
const TEA_MV   = 0.04;
const PLAZO_MESES = 300;
const BBP_TECHO = 367600;

const soles = (n) => "S/" + Math.round(n).toLocaleString("en-US");
const dots  = (v) => "●".repeat(v) + "○".repeat(5 - v);

export default function DistritoSelector() {
  const { plan, updatePlan } = usePlan();
  const { sueldo, ratio, m2, inicial, tasaPaso1, distritoIndex } = plan;

  const computed = useMemo(() => {
    const tea = tasaPaso1 === "MV" ? TEA_MV : TEA_TRAD;
    const cuota = sueldo * (ratio / 100);
    const mr = tea / 12;
    const prestamo = (cuota * (1 - Math.pow(1 + mr, -PLAZO_MESES))) / mr;
    const capacidad = prestamo / (1 - inicial / 100);
    const precioObjetivo = distritoIndex !== null
      ? DISTRITOS[distritoIndex].p * m2
      : capacidad;
    return { prestamo, cuota, capacidad, precioObjetivo };
  }, [sueldo, ratio, m2, inicial, tasaPaso1, distritoIndex]);

  useEffect(() => {
    updatePlan({
      prestamo: computed.prestamo,
      cuota: computed.cuota,
      precioObjetivo: computed.precioObjetivo,
    });
  }, [computed.prestamo, computed.cuota, computed.precioObjetivo, updatePlan]);

  function handleDistritoClick(i) {
    const deselect = distritoIndex === i;
    updatePlan({
      distritoIndex: deselect ? null : i,
      distritoNombre: deselect ? null : DISTRITOS[i].n,
    });
  }

  return (
    <section className="tool">
      <h2>Paso 1 · Distrito óptimo</h2>

      <div className="controls">
        <Range label="Sueldo mensual" min={5000} max={15000} step={500}
          value={sueldo} onChange={(v) => updatePlan({ sueldo: v })} fmt={soles} />
        <Range label="Cuota / ingreso" min={20} max={35} step={1}
          value={ratio} onChange={(v) => updatePlan({ ratio: v })} fmt={(v) => v + "%"} />
        <Range label="Metros buscados" min={45} max={120} step={5}
          value={m2} onChange={(v) => updatePlan({ m2: v })} fmt={(v) => v + " m²"} />
        <Range label="Cuota inicial" min={10} max={30} step={1}
          value={inicial} onChange={(v) => updatePlan({ inicial: v })} fmt={(v) => v + "%"} />
      </div>

      <div className="tasa-toggle">
        <button className={tasaPaso1 === "TR" ? "active" : ""}
          onClick={() => updatePlan({ tasaPaso1: "TR" })}>Tradicional · TEA 7.9%</button>
        <button className={tasaPaso1 === "MV" ? "active" : ""}
          onClick={() => updatePlan({ tasaPaso1: "MV" })}>MiVivienda · TREA 4%</button>
      </div>

      <div className="metrics">
        <Metric label="Préstamo estimado"          value={soles(computed.prestamo)} />
        <Metric label="Inmueble objetivo"           value={soles(computed.capacidad)} />
        <Metric label="Cuota mensual aprox."        value={soles(computed.cuota)} />
      </div>

      {computed.precioObjetivo > BBP_TECHO && (
        <div className="info-badge">
          ℹ Con este precio objetivo el BBP convencional no aplica (techo S/367,600). Lo verás detallado en el Paso 3.
        </div>
      )}

      <div className="cards">
        {DISTRITOS.map((d, i) => {
          const precioTotal = d.p * m2;
          const alcanza  = precioTotal <= computed.capacidad;
          const selected = distritoIndex === i;
          return (
            <article
              key={d.n}
              className={"card" + (selected ? " selected" : "")}
              onClick={() => handleDistritoClick(i)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && handleDistritoClick(i)}
            >
              <div className="card-head">
                <strong>{d.n}</strong>
                {selected && <span className="card-check">✓</span>}
                <span className={"tier " + (d.tier === "Lima Top" ? "tier-top" : "tier-mod")}>{d.tier}</span>
              </div>
              <p className="desc">{d.t}</p>
              <div className="row"><span>Seguridad/orden</span><span title={`${d.seg}/5`}>{dots(d.seg)}</span></div>
              <div className="row"><span>Cercanía com./edu.</span><span title={`${d.cerc}/5`}>{dots(d.cerc)}</span></div>
              <div className="unit">S/{d.p.toLocaleString("en-US")}/m² · {m2}m²</div>
              <div className="price">{soles(precioTotal)}</div>
              <span className={"badge " + (alcanza ? "ok" : "warn")}>
                {alcanza ? "Dentro de alcance" : "Sobre tu rango"}
              </span>
            </article>
          );
        })}
      </div>

      <p className="scale-hint">● = mayor puntuación en escala 1–5</p>

      <p className="note">
        Precio/m² ref. Urbania abr. 2026. Seguridad y cercanía son valoraciones cualitativas.
        Cálculo a TEA {tasaPaso1 === "MV" ? "4% (MiVivienda)" : "7.9% (tradicional)"}, 25 años.
        Verificar antes de decidir.
      </p>
    </section>
  );
}

function Range({ label, min, max, step, value, onChange, fmt }) {
  return (
    <label className="range">
      <span className="range-label">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
      <span className="range-out">{fmt(value)}</span>
    </label>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
    </div>
  );
}
```

- [ ] **Step 2: Verify**

Wrap App.jsx with `PlanProvider` temporarily. Confirm: sliders update metrics; MiVivienda toggle changes which districts show "dentro de alcance"; district card click shows terracota highlight + checkmark; click same card deselects; BBP badge appears when `precioObjetivo > 367,600`.

- [ ] **Step 3: Commit**

```bash
git add src/components/DistritoSelector.jsx
git commit -m "feat: connect DistritoSelector to PlanContext, add card selection and MiVivienda toggle"
```

---

### Task 5: DescuentoEtapas — plan integration and card selection

**Files:**
- Modify: `src/components/DescuentoEtapas.jsx`

**Interfaces:**
- Consumes: `plan.precioObjetivo`, `plan.distritoNombre`, `plan.etapaIndex`
- Produces: writes `{ etapaIndex, etapaNombre, descuentoPct, precioConDescuento }` to plan

- [ ] **Step 1: Replace `src/components/DescuentoEtapas.jsx` completely**

```jsx
import { usePlan } from "../context/PlanContext.jsx";

const ETAPAS = [
  { n: "Pozo / lanzamiento", dmin: 12, dmax: 15, riesgo: 5, t: "Antes de excavar. Máximo descuento, esperas ~2-3 años" },
  { n: "En construcción",    dmin: 8,  dmax: 12, riesgo: 3, t: "Obra avanzada. Buen descuento, plusvalía 10-15%" },
  { n: "Pre-entrega",        dmin: 4,  dmax: 7,  riesgo: 2, t: "Casi listo. Menor descuento, ves el avance real" },
  { n: "Entrega inmediata",  dmin: 3,  dmax: 6,  riesgo: 1, t: "Listo para mudarte. Negocias sobre lista, cero espera" },
];

const TACTICAS = [
  "Comprar en lanzamiento / pozo (mayor descuento)",
  "Pagar inicial con mayor % (palanca de negociación)",
  "Elegir piso/vista menos demandado (saldos)",
  "Cerrar fin de mes/trimestre (metas del vendedor)",
  "Negociar estacionamiento/depósito incluido",
  "Avisos con +6 meses publicados ceden más",
];

const soles = (n) => "S/" + Math.round(n).toLocaleString("en-US");
const bars  = (v) => "▰".repeat(v) + "▱".repeat(5 - v);

export default function DescuentoEtapas() {
  const { plan, updatePlan } = usePlan();
  const precioBase = plan.precioObjetivo ?? 360000;
  const { etapaIndex } = plan;

  function handleEtapaClick(i) {
    if (etapaIndex === i) {
      updatePlan({ etapaIndex: null, etapaNombre: null, descuentoPct: null, precioConDescuento: null });
    } else {
      const e = ETAPAS[i];
      const descuentoPct = (e.dmin + e.dmax) / 2;
      updatePlan({
        etapaIndex: i,
        etapaNombre: e.n,
        descuentoPct,
        precioConDescuento: Math.round(precioBase * (1 - descuentoPct / 100)),
      });
    }
  }

  return (
    <section className="tool">
      <h2>Paso 2 · Mejor descuento</h2>

      <div className="price-context">
        <span className="price-context-label">Precio de referencia</span>
        <span className="price-context-value">{soles(precioBase)}</span>
        {plan.distritoNombre && (
          <span className="price-context-source">{plan.distritoNombre}</span>
        )}
      </div>

      <div className="cards">
        {ETAPAS.map((e, i) => {
          const ahMin   = Math.round((precioBase * e.dmin) / 100);
          const ahMax   = Math.round((precioBase * e.dmax) / 100);
          const selected = etapaIndex === i;
          return (
            <article
              key={e.n}
              className={"card" + (selected ? " selected" : "")}
              onClick={() => handleEtapaClick(i)}
              role="button"
              tabIndex={0}
              onKeyDown={(ev) => ev.key === "Enter" && handleEtapaClick(i)}
            >
              <div className="card-head">
                <strong>{e.n}</strong>
                {selected && <span className="card-check">✓</span>}
              </div>
              <p className="desc">{e.t}</p>
              <div className="sub">Descuento</div>
              <div className="big">{e.dmin}–{e.dmax}%</div>
              <div className="sub">Ahorro estimado</div>
              <div className="big ok-text">{soles(ahMin)} – {soles(ahMax)}</div>
              <div className="row">
                <span>Riesgo</span>
                <span title={`${e.riesgo}/5`}>{bars(e.riesgo)}</span>
              </div>
            </article>
          );
        })}
      </div>

      {etapaIndex !== null && (
        <div className="alert alert-ok">
          ✓ Precio con descuento aplicado: <strong>{soles(plan.precioConDescuento)}</strong>
          {" "}(−{ETAPAS[etapaIndex].dmin}–{ETAPAS[etapaIndex].dmax}% sobre {soles(precioBase)})
        </div>
      )}

      <div className="panel">
        <strong>Tácticas para sumar descuento</strong>
        <ul className="tactics">
          {TACTICAS.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </div>

      <p className="scale-hint">▰ = mayor riesgo en escala 1–5</p>

      <p className="note">
        Rangos referenciales (preventa 8–15%; lista→cierre 5–12%). Verifica que la inmobiliaria
        tenga proyectos entregados, terreno en SUNARP sin cargas y contrato con penalidad por atraso.
        Verificar antes de decidir.
      </p>
    </section>
  );
}
```

- [ ] **Step 2: Verify**

Confirm "Precio de referencia" shows the value from DistritoSelector; clicking an etapa highlights it and shows the discounted price alert; clicking again deselects.

- [ ] **Step 3: Commit**

```bash
git add src/components/DescuentoEtapas.jsx
git commit -m "feat: connect DescuentoEtapas to PlanContext, add etapa card selection"
```

---

### Task 6: EstructuraPago — plan integration and separated alerts

**Files:**
- Modify: `src/components/EstructuraPago.jsx`

**Interfaces:**
- Consumes: `plan.precioConDescuento`, `plan.precioObjetivo`, `plan.inicial`, `plan.plazo`, `plan.prepago`, `plan.verde`, `plan.modo`, `plan.etapaNombre`
- Produces: writes `{ inicial, plazo, prepago, verde, modo }` to plan

- [ ] **Step 1: Replace `src/components/EstructuraPago.jsx` completely**

```jsx
import { useMemo } from "react";
import { usePlan } from "../context/PlanContext.jsx";

const TEA_MV      = 0.04;
const TEA_TRAD    = 0.079;
const COSTO_CIERRE = 0.05;
const TECHO_MV    = 464200;
const SUELDO_TOPE = 10000;

const soles = (n) => "S/" + Math.round(n).toLocaleString("en-US");

function calcBBP(precio, verde) {
  let base, tramo;
  if      (precio <= 99600)  { base = 27800; tramo = "Tramo 1"; }
  else if (precio <= 149200) { base = 23200; tramo = "Tramo 2"; }
  else if (precio <= 248300) { base = 21200; tramo = "Tramo 3"; }
  else if (precio <= 367600) { base =  7900; tramo = "Tramo 4"; }
  else                       { base =     0; tramo = "Sobre techo BBP"; }
  if (verde && base > 0) base = Math.round(base * 1.21);
  return { base, tramo };
}

function amortizar(principal, anual, meses, prepagoAnual) {
  const r = anual / 12;
  const cuota = r === 0 ? principal / meses : (principal * r) / (1 - Math.pow(1 + r, -meses));
  let saldo = principal, intTot = 0, m = 0;
  while (saldo > 0.5 && m < meses + 1) {
    const i = saldo * r;
    intTot += i;
    saldo -= cuota - i;
    m++;
    if (m % 12 === 0 && prepagoAnual > 0 && saldo > 0) saldo -= prepagoAnual;
    if (saldo < 0) saldo = 0;
    if (m > 600) break;
  }
  return { cuota, intTot, meses: m };
}

export default function EstructuraPago() {
  const { plan, updatePlan } = usePlan();
  const { inicial, plazo, prepago, verde, modo, etapaNombre } = plan;
  const precio = plan.precioConDescuento ?? plan.precioObjetivo ?? 360000;

  const r = useMemo(() => {
    const tasa        = modo === "MV" ? TEA_MV : TEA_TRAD;
    const iniMonto    = precio * (inicial / 100);
    const cierreMonto = precio * COSTO_CIERRE;
    const bono        = calcBBP(precio, verde);
    const deudaNeta   = Math.max(precio - iniMonto - bono.base, 0);
    const sim         = amortizar(deudaNeta, tasa, plazo * 12, prepago);

    const avisosWarn = [];
    const avisosOk   = [];
    if (modo === "MV" && precio > TECHO_MV)
      avisosWarn.push("⚠ Superas el techo MiVivienda (S/464,200): no aplicaría la TREA 4%.");
    if (bono.base === 0 && modo === "MV")
      avisosWarn.push("⚠ Sobre ~S/367,600 el BBP convencional no aplica. Bajar el precio lo activa.");
    if (sim.cuota > SUELDO_TOPE * 0.3)
      avisosWarn.push(`⚠ Cuota (${soles(sim.cuota)}) sobre el 30% de S/10,000. Sube inicial o plazo.`);
    if (prepago > 0)
      avisosOk.push(`✓ Con prepagos terminas en ~${(sim.meses / 12).toFixed(1)} años (de ${plazo}).`);
    if (bono.base > 0)
      avisosOk.push(`✓ El bono baja tu deuda en ${soles(bono.base)} sin costarte nada.`);

    return {
      iniMonto, cierreMonto, bono, deudaNeta,
      efectivo: iniMonto + cierreMonto,
      cuota: sim.cuota, intTot: sim.intTot,
      total: iniMonto + cierreMonto + deudaNeta + sim.intTot,
      avisosWarn, avisosOk,
    };
  }, [precio, inicial, plazo, prepago, verde, modo]);

  return (
    <section className="tool">
      <h2>Paso 3 · Estructura de pago</h2>

      <div className="price-context">
        <span className="price-context-label">Precio del inmueble</span>
        <span className="price-context-value">{soles(precio)}</span>
        {etapaNombre && <span className="price-context-source">{etapaNombre} aplicado</span>}
      </div>

      <div className="controls">
        <Range label="Cuota inicial" min={10} max={30} step={1}
          value={inicial} onChange={(v) => updatePlan({ inicial: v })}
          fmt={(v) => `${v}% (${soles(precio * v / 100)})`} />
        <Range label="Plazo (años)" min={10} max={25} step={5}
          value={plazo} onChange={(v) => updatePlan({ plazo: v })} fmt={(v) => v + " años"} />
        <Range label="Prepago extra / año" min={0} max={12000} step={1000}
          value={prepago} onChange={(v) => updatePlan({ prepago: v })} fmt={soles} />
        <label className="check">
          <input type="checkbox" checked={verde}
            onChange={(e) => updatePlan({ verde: e.target.checked })} />
          Vivienda sostenible (Bono Verde)
        </label>
      </div>

      <div className="toggle">
        <button className={modo === "MV" ? "active" : ""} onClick={() => updatePlan({ modo: "MV" })}>
          MiVivienda · TREA 4%
        </button>
        <button className={modo === "TR" ? "active" : ""} onClick={() => updatePlan({ modo: "TR" })}>
          Tradicional · TEA 7.9%
        </button>
      </div>

      <div className="metrics two">
        <Metric label="Bono del Buen Pagador"
          value={r.bono.base > 0 ? "− " + soles(r.bono.base) : "S/0"}
          hint={r.bono.tramo + (verde && r.bono.base > 0 ? " + verde" : "")} />
        <Metric label="Costos de cierre (~5%)" value={soles(r.cierreMonto)}
          hint="alcabala, notaría, SUNARP, tasación" />
      </div>

      <div className="metrics two">
        <Metric label="Efectivo que necesitas (inicial + cierre)" value={soles(r.efectivo)} highlight />
        <Metric label="Deuda a financiar (− bono)" value={soles(r.deudaNeta)} />
      </div>

      <div className="metrics">
        <Metric label="Cuota mensual"       value={soles(r.cuota)} />
        <Metric label="Intereses totales"   value={soles(r.intTot)} />
        <Metric label="Costo total de la casa" value={soles(r.total)} />
      </div>

      {r.avisosWarn.length > 0 && (
        <div className="alert alert-warn">
          {r.avisosWarn.map((a, i) => <div key={i}>{a}</div>)}
        </div>
      )}
      {r.avisosOk.length > 0 && (
        <div className="alert alert-ok">
          {r.avisosOk.map((a, i) => <div key={i}>{a}</div>)}
        </div>
      )}

      <p className="note">
        BBP por tramos (D.S. 011-2026-VIVIENDA). Bono Verde hasta ~S/33,700. Costos de cierre al 5%.
        TREA 4% promocional (confirmar vigencia), sin seguros. La simulación vinculante la da el banco.
        Verificar antes de decidir.
      </p>
    </section>
  );
}

function Range({ label, min, max, step, value, onChange, fmt }) {
  return (
    <label className="range">
      <span className="range-label">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
      <span className="range-out">{fmt(value)}</span>
    </label>
  );
}

function Metric({ label, value, hint, highlight }) {
  return (
    <div className={"metric" + (highlight ? " highlight" : "")}>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      {hint && <div className="metric-hint">{hint}</div>}
    </div>
  );
}
```

- [ ] **Step 2: Verify**

Confirm: price shows discounted value from Step 2 (if etapa selected), otherwise Step 1 price. Warn and ok alerts render in separate blocks with different background colors. Sliders update all metrics in real time.

- [ ] **Step 3: Commit**

```bash
git add src/components/EstructuraPago.jsx
git commit -m "feat: connect EstructuraPago to PlanContext, separate warn/ok alerts"
```

---

### Task 7: StepperNav

**Files:**
- Create: `src/components/StepperNav.jsx`
- Modify: `src/styles.css`

**Interfaces:**
- Consumes: `activeStep: number`, `completedSteps: Set<number>`, `onStepClick: (step: number) => void`

- [ ] **Step 1: Create `src/components/StepperNav.jsx`**

```jsx
const LABELS = ["Distrito", "Descuento", "Pago"];

export default function StepperNav({ activeStep, completedSteps, onStepClick }) {
  return (
    <nav className="stepper" aria-label="Pasos del plan">
      {LABELS.map((label, idx) => {
        const step    = idx + 1;
        const isDone  = completedSteps.has(step);
        const isActive = activeStep === step;
        const lineDone = completedSteps.has(idx); // line N is done when step N-1 is completed
        const nodeCls = "step-node" + (isDone ? " done" : isActive ? " active" : "");
        return (
          <div className="step-group" key={step}>
            {idx > 0 && <div className={"step-line" + (lineDone ? " done" : "")} />}
            <div className="step-item">
              <button
                className={nodeCls}
                onClick={() => isDone && onStepClick(step)}
                disabled={!isDone && !isActive}
                aria-current={isActive ? "step" : undefined}
              >
                {isDone ? "✓" : step}
              </button>
              <span className={"step-label" + (isActive ? " active" : "")}>{label}</span>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
```

- [ ] **Step 2: Append stepper CSS to `src/styles.css`**

```css
/* StepperNav */
.stepper { display: flex; align-items: flex-start; justify-content: center;
  gap: 0; margin: 0 0 2rem; padding-top: 1.5rem; }
.step-group { display: flex; align-items: flex-start; }
.step-item { display: flex; flex-direction: column; align-items: center; }
.step-line { width: 60px; height: 2px; background: var(--step-pending);
  margin-top: 17px; flex-shrink: 0; }
.step-line.done { background: var(--step-done); }
.step-node { width: 36px; height: 36px; border-radius: 50%;
  border: 2px solid var(--step-pending); background: var(--surface);
  color: var(--muted); font-size: 14px; font-weight: 500; cursor: default;
  display: flex; align-items: center; justify-content: center; transition: all .2s; }
.step-node.active { border-color: var(--step-active); color: var(--step-active);
  background: var(--accent-bg); }
.step-node.done { background: var(--step-done); border-color: var(--step-done);
  color: #fff; cursor: pointer; }
.step-node.done:hover { opacity: .85; }
.step-label { font-size: 12px; color: var(--muted); margin-top: 6px; white-space: nowrap; }
.step-label.active { color: var(--accent); font-weight: 500; }
```

- [ ] **Step 3: Verify**

Temporarily in `App.jsx` render three steppers to test all state combos:
```jsx
import StepperNav from "./components/StepperNav.jsx";
// inside App return, above the three tool components:
<StepperNav activeStep={1} completedSteps={new Set([])}   onStepClick={() => {}} />
<StepperNav activeStep={2} completedSteps={new Set([1])}  onStepClick={() => {}} />
<StepperNav activeStep={3} completedSteps={new Set([1,2])} onStepClick={() => {}} />
```
Confirm: node 1 active shows terracota border; completed nodes show filled terracota + checkmark; lines fill terracota when step before them is complete. Remove the temporary renders after confirming.

- [ ] **Step 4: Commit**

```bash
git add src/components/StepperNav.jsx src/styles.css
git commit -m "feat: add StepperNav with active/completed/pending visual states"
```

---

### Task 8: ContextPanel

**Files:**
- Create: `src/components/ContextPanel.jsx`
- Modify: `src/styles.css`

**Interfaces:**
- Consumes: `activeStep: number`, `usePlan()` internally

- [ ] **Step 1: Create `src/components/ContextPanel.jsx`**

```jsx
import { usePlan } from "../context/PlanContext.jsx";

const soles = (n) => n == null ? "—" : "S/" + Math.round(n).toLocaleString("en-US");

export default function ContextPanel({ activeStep }) {
  const { plan } = usePlan();
  if (activeStep === 1) return null;

  return (
    <aside className="context-panel">
      <details open>
        <summary className="ctx-panel-title">Decisiones previas</summary>

        <div className="ctx-section">
          <div className="ctx-title">Tu perfil</div>
          <div className="ctx-row"><span>Sueldo</span><span>{soles(plan.sueldo)}</span></div>
          <div className="ctx-row"><span>Cuota/ing.</span><span>{plan.ratio}%</span></div>
          <div className="ctx-row"><span>Metros</span><span>{plan.m2} m²</span></div>
          <div className="ctx-row"><span>Inicial</span><span>{plan.inicial}%</span></div>
        </div>

        <div className="ctx-section">
          <div className="ctx-title">Capacidad estimada</div>
          <div className="ctx-amount">{soles(plan.prestamo)}</div>
          <div className="ctx-hint">préstamo estimado</div>
        </div>

        <div className="ctx-section">
          <div className="ctx-title">Distrito elegido</div>
          {plan.distritoNombre
            ? (<>
                <div className="ctx-amount ctx-accent">{plan.distritoNombre}</div>
                <div className="ctx-amount">{soles(plan.precioObjetivo)}</div>
              </>)
            : <div className="ctx-missing">Sin selección — objetivo: {soles(plan.precioObjetivo)}</div>}
        </div>

        {activeStep === 3 && (
          <div className="ctx-section">
            <div className="ctx-title">Etapa elegida</div>
            {plan.etapaNombre
              ? (<>
                  <div className="ctx-amount ctx-accent">{plan.etapaNombre}</div>
                  <div className="ctx-row"><span>Descuento</span><span>~{plan.descuentoPct?.toFixed(1)}%</span></div>
                  <div className="ctx-amount">{soles(plan.precioConDescuento)}</div>
                </>)
              : <div className="ctx-missing">Sin etapa — sin descuento aplicado</div>}
          </div>
        )}
      </details>
    </aside>
  );
}
```

- [ ] **Step 2: Append ContextPanel CSS to `src/styles.css`**

```css
/* ContextPanel */
.context-panel { background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 1rem 1.1rem; }
.context-panel details[open] summary { margin-bottom: .75rem; }
.context-panel summary { cursor: pointer; list-style: none; }
.context-panel summary::-webkit-details-marker { display: none; }
.ctx-panel-title { font-size: 12px; font-weight: 600; color: var(--text);
  letter-spacing: .04em; text-transform: uppercase; }
.ctx-section { margin-bottom: .85rem; padding-bottom: .85rem;
  border-bottom: 1px solid var(--border); }
.ctx-section:last-child { margin-bottom: 0; padding-bottom: 0; border-bottom: none; }
.ctx-title { font-size: 10px; color: var(--muted); text-transform: uppercase;
  letter-spacing: .05em; margin-bottom: .4rem; }
.ctx-row { display: flex; justify-content: space-between; font-size: 13px;
  color: var(--text); margin-bottom: .2rem; }
.ctx-amount { font-size: 15px; font-weight: 500; color: var(--text); margin-bottom: .1rem; }
.ctx-amount.ctx-accent { font-size: 14px; color: var(--accent); }
.ctx-hint { font-size: 11px; color: var(--hint); }
.ctx-missing { font-size: 12px; color: var(--hint); font-style: italic; }
```

- [ ] **Step 3: Verify**

Temporarily render `<ContextPanel activeStep={2} />` inside `PlanProvider`. Select a district in DistritoSelector, confirm it appears in the panel. Switch to `activeStep={3}`, confirm etapa section appears. Remove temporary render after confirming.

- [ ] **Step 4: Commit**

```bash
git add src/components/ContextPanel.jsx src/styles.css
git commit -m "feat: add ContextPanel showing prior-step decisions"
```

---

### Task 9: AdvisorPanel

**Files:**
- Create: `src/components/AdvisorPanel.jsx`
- Modify: `src/styles.css`

**Interfaces:**
- Consumes: `activeStep: number`, `usePlan()`, `advisorContent` from `../data/advisorContent.js`

- [ ] **Step 1: Create `src/components/AdvisorPanel.jsx`**

```jsx
import { usePlan } from "../context/PlanContext.jsx";
import { advisorContent } from "../data/advisorContent.js";

export default function AdvisorPanel({ activeStep }) {
  const { plan } = usePlan();
  const content = advisorContent[`step${activeStep}`];
  if (!content) return null;
  const consejo = content.consejo(plan);

  return (
    <aside className="advisor-panel">
      <details open>
        <summary className="adv-panel-title">Asesor</summary>

        <div className="adv-section">
          <div className="adv-label">¿Qué hace este paso?</div>
          <p className="adv-text">{content.que}</p>
        </div>

        <div className="adv-section">
          <div className="adv-label">Variables clave</div>
          <ul className="adv-vars">
            {content.variables.map((v) => (
              <li key={v.nombre}><strong>{v.nombre}</strong>: {v.detalle}</li>
            ))}
          </ul>
        </div>

        <div className="adv-tip">
          <div className="adv-tip-label">Consejo</div>
          <p className="adv-tip-text">{consejo}</p>
        </div>
      </details>
    </aside>
  );
}
```

- [ ] **Step 2: Append AdvisorPanel CSS to `src/styles.css`**

```css
/* AdvisorPanel */
.advisor-panel { background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 1rem 1.1rem; }
.advisor-panel details[open] summary { margin-bottom: .75rem; }
.advisor-panel summary { cursor: pointer; list-style: none; }
.advisor-panel summary::-webkit-details-marker { display: none; }
.adv-panel-title { font-size: 12px; font-weight: 600; color: var(--text);
  letter-spacing: .04em; text-transform: uppercase; }
.adv-section { margin-bottom: .85rem; }
.adv-label { font-size: 10px; color: var(--muted); text-transform: uppercase;
  letter-spacing: .05em; margin-bottom: .35rem; }
.adv-text { font-size: 13px; color: var(--text); line-height: 1.5; margin: 0; }
.adv-vars { margin: 0; padding-left: 16px; }
.adv-vars li { font-size: 12px; color: var(--muted); line-height: 1.5; margin-bottom: .3rem; }
.adv-vars li strong { color: var(--text); }
.adv-tip { background: var(--accent-bg); border-radius: var(--radius-sm); padding: .75rem 1rem; }
.adv-tip-label { font-size: 10px; color: var(--accent-text); text-transform: uppercase;
  letter-spacing: .05em; font-weight: 600; margin-bottom: .3rem; }
.adv-tip-text { font-size: 13px; color: var(--accent-text); line-height: 1.5; margin: 0; }
```

- [ ] **Step 3: Verify**

Render `<AdvisorPanel activeStep={1} />` temporarily. Confirm all three sections render. Change to `activeStep={3}` with `modo="MV"` and `precioObjetivo > 367600` in plan — confirm the consejo tip changes dynamically.

- [ ] **Step 4: Commit**

```bash
git add src/components/AdvisorPanel.jsx src/styles.css
git commit -m "feat: add AdvisorPanel with contextual advice per step"
```

---

### Task 10: StepFooter

**Files:**
- Create: `src/components/StepFooter.jsx`
- Modify: `src/styles.css`

**Interfaces:**
- Consumes: `activeStep: number`, `onPrev: () => void`, `onNext: () => void`

- [ ] **Step 1: Create `src/components/StepFooter.jsx`**

```jsx
import { useState } from "react";
import { usePlan } from "../context/PlanContext.jsx";

export default function StepFooter({ activeStep, onPrev, onNext }) {
  const { plan } = usePlan();
  const [toast, setToast] = useState(false);

  function handleNext() {
    const missing =
      (activeStep === 1 && plan.distritoIndex === null) ||
      (activeStep === 2 && plan.etapaIndex === null);
    if (missing) {
      setToast(true);
      setTimeout(() => setToast(false), 3000);
    }
    onNext();
  }

  const toastMsg = activeStep === 1
    ? "Selecciona un distrito para un cálculo más preciso en los pasos siguientes."
    : "Selecciona una etapa de obra para aplicar el descuento en el Paso 3.";

  return (
    <div className="step-footer">
      {toast && <div className="step-toast">{toastMsg}</div>}
      <div className="step-footer-btns">
        {activeStep > 1 && (
          <button className="step-btn step-btn-prev" onClick={onPrev}>← Anterior</button>
        )}
        {activeStep < 3 && (
          <button className="step-btn step-btn-next" onClick={handleNext}>Siguiente →</button>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Append StepFooter CSS to `src/styles.css`**

```css
/* StepFooter */
.step-footer { margin-top: 2rem; }
.step-footer-btns { display: flex; gap: 12px; }
.step-btn { padding: 10px 22px; font-size: 14px; border-radius: var(--radius-sm);
  cursor: pointer; font-weight: 500; border: none; transition: opacity .15s; }
.step-btn:hover { opacity: .85; }
.step-btn-prev { background: var(--surface-2); color: var(--text);
  border: 1px solid var(--border-2); }
.step-btn-next { background: var(--accent); color: #fff; margin-left: auto; }
.step-toast { font-size: 13px; color: var(--gold-text); background: var(--gold-bg);
  border-radius: var(--radius-sm); padding: 8px 14px; margin-bottom: .75rem; }
```

- [ ] **Step 3: Verify**

Temporarily render `<StepFooter activeStep={1} onPrev={() => {}} onNext={() => {}} />` (inside `PlanProvider`). Confirm: "Siguiente →" button is terracota; "← Anterior" is hidden; clicking "Siguiente" without a district shows the gold toast for 3 seconds, then it disappears.

- [ ] **Step 4: Commit**

```bash
git add src/components/StepFooter.jsx src/styles.css
git commit -m "feat: add StepFooter with previous/next navigation and selection toast"
```

---

### Task 11: WizardLayout + Wizard orchestrator

**Files:**
- Create: `src/components/WizardLayout.jsx`
- Create: `src/components/Wizard.jsx`
- Modify: `src/styles.css`

**Interfaces:**
- WizardLayout: `{ contextSlot, toolSlot, advisorSlot }` — renders 3-column grid
- Wizard: no props — reads PlanContext; renders full step UI

- [ ] **Step 1: Create `src/components/WizardLayout.jsx`**

```jsx
export default function WizardLayout({ contextSlot, toolSlot, advisorSlot }) {
  return (
    <div className="wizard-layout">
      <div className="wizard-context">{contextSlot}</div>
      <div className="wizard-center">{toolSlot}</div>
      <div className="wizard-advisor">{advisorSlot}</div>
    </div>
  );
}
```

- [ ] **Step 2: Append WizardLayout CSS to `src/styles.css`**

```css
/* WizardLayout */
.wizard-layout { display: grid; grid-template-columns: 220px 1fr 260px;
  gap: 24px; align-items: start; }
.wizard-center { min-width: 0; }

@media (max-width: 1023px) {
  .wizard-layout { grid-template-columns: 1fr 240px; }
  .wizard-context { grid-column: 1 / -1; }
}
@media (max-width: 767px) {
  .wizard-layout { grid-template-columns: 1fr; }
}

/* On desktop: panels open by default, hide the summary toggle */
@media (min-width: 1024px) {
  .context-panel details,
  .advisor-panel details { display: contents; }
  .context-panel summary,
  .advisor-panel summary { display: none; }
}
```

- [ ] **Step 3: Create `src/components/Wizard.jsx`**

```jsx
import { useState } from "react";
import StepperNav       from "./StepperNav.jsx";
import WizardLayout     from "./WizardLayout.jsx";
import ContextPanel     from "./ContextPanel.jsx";
import AdvisorPanel     from "./AdvisorPanel.jsx";
import StepFooter       from "./StepFooter.jsx";
import DistritoSelector from "./DistritoSelector.jsx";
import DescuentoEtapas  from "./DescuentoEtapas.jsx";
import EstructuraPago   from "./EstructuraPago.jsx";

const STEP_COMPONENTS = {
  1: DistritoSelector,
  2: DescuentoEtapas,
  3: EstructuraPago,
};

export default function Wizard() {
  const [activeStep, setActiveStep]       = useState(1);
  const [completedSteps, setCompletedSteps] = useState(new Set());

  function goTo(step) { setActiveStep(step); }

  function handleNext() {
    setCompletedSteps((prev) => new Set([...prev, activeStep]));
    setActiveStep((s) => Math.min(s + 1, 3));
  }

  function handlePrev() {
    setActiveStep((s) => Math.max(s - 1, 1));
  }

  const ActiveTool = STEP_COMPONENTS[activeStep];

  return (
    <div className="wizard">
      <StepperNav
        activeStep={activeStep}
        completedSteps={completedSteps}
        onStepClick={goTo}
      />
      <WizardLayout
        contextSlot={<ContextPanel activeStep={activeStep} />}
        toolSlot={
          <>
            <ActiveTool />
            <StepFooter activeStep={activeStep} onPrev={handlePrev} onNext={handleNext} />
          </>
        }
        advisorSlot={<AdvisorPanel activeStep={activeStep} />}
      />
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/WizardLayout.jsx src/components/Wizard.jsx src/styles.css
git commit -m "feat: add WizardLayout grid and Wizard step orchestrator"
```

---

### Task 12: App integration and final verification

**Files:**
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `PlanProvider`, `Wizard`
- Produces: final working app

- [ ] **Step 1: Replace `src/App.jsx`**

```jsx
import { PlanProvider } from "./context/PlanContext.jsx";
import Wizard from "./components/Wizard.jsx";
import "./styles.css";

export default function App() {
  return (
    <PlanProvider>
      <main className="app">
        <header className="hero">
          <h1>Plan de compra de inmueble · Lima</h1>
          <p>Tres herramientas para decidir dónde comprar, cómo conseguir el mejor descuento
            y cómo estructurar el pago para gastar lo menos posible.
            Datos referenciales 2026 — verificar antes de decidir.</p>
        </header>
        <Wizard />
        <footer className="foot">
          Herramienta referencial. No sustituye asesoría legal, tributaria ni de crédito profesional en Perú.
          Cifras volátiles (tasas, bonos, precios, UIT) — verificar en SBS, Fondo MiVivienda, SUNARP, SUNAT y MEF al decidir.
        </footer>
      </main>
    </PlanProvider>
  );
}
```

- [ ] **Step 2: Full flow verification**

Run `npm run dev`. Open http://localhost:5174/inmo-plan/ and verify:

**Step 1:**
- Move "Sueldo mensual" slider → metrics update, district badges recalculate
- Toggle "MiVivienda · TREA 4%" → more districts show "Dentro de alcance"
- Click a district card → terracota border + checkmark appear
- Click same district → deselects
- When precioObjetivo > 367,600 → gold info badge appears about BBP

**Step 1 → Step 2:**
- Click "Siguiente →" → Step 1 node fills terracota with checkmark, Step 2 loads
- Left context panel shows selected district (or "Sin selección" if none)
- "Precio de referencia" at top of Step 2 matches Step 1 output
- Advisor panel shows Step 2 content

**Step 2:**
- Click an etapa card → highlights, alert shows discounted price
- Deselect → alert disappears

**Step 2 → Step 3:**
- Click "Siguiente →" → Step 3 loads
- Left context panel shows district + etapa decisions
- "Precio del inmueble" at top of Step 3 shows discounted price (if etapa selected)
- Warn ⚠ and ok ✓ alerts render in separate blocks

**Back navigation:**
- Click completed step node → navigates back
- Make a change → navigate forward → context panel reflects the change

**Mobile (resize to 375px):**
- Single-column layout
- Context and advisor panels collapse to accordion `<details>` elements
- Stepper is still visible and usable

**Dark mode (toggle via OS or DevTools):**
- Warm dark palette renders; accent colors are lighter terracota/green variants

- [ ] **Step 3: Final commit**

```bash
git add src/App.jsx
git commit -m "feat: wire App with PlanProvider and Wizard — wizard redesign complete"
```
