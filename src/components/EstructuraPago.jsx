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
        <Range label="Prepago extra / año" min={0} max={30000} step={1000}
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
