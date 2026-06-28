import { useState, useMemo } from "react";

// Paso 3 — Estructura de pago óptima.
// Modela tasa (MiVivienda TREA 4% vs tradicional 7.9%), inicial, plazo, prepago,
// Bono del Buen Pagador por tramos (D.S. 011-2026-VIVIENDA) y costos de cierre (~5%).
// Devuelve cuota, intereses, efectivo necesario y costo total. Referencial.

const TEA_MV = 0.04;        // TREA promocional MiVivienda (confirmar vigencia)
const TEA_TRAD = 0.079;     // tradicional ~7.9%
const COSTO_CIERRE = 0.05;  // alcabala, notaría, SUNARP, tasación (~3-8%)
const TECHO_MV = 464200;    // techo Nuevo Crédito MiVivienda 2026
const SUELDO_TOPE = 10000;  // para el chequeo de cuota <= 30%

const soles = (n) => "S/" + Math.round(n).toLocaleString("en-US");

// Bono del Buen Pagador 2026 por tramo de valor de vivienda (D.S. 011-2026-VIVIENDA)
function calcBBP(precio, verde) {
  let base, tramo;
  if (precio <= 99600)       { base = 27800; tramo = "Tramo 1"; }
  else if (precio <= 149200) { base = 23200; tramo = "Tramo 2"; }
  else if (precio <= 248300) { base = 21200; tramo = "Tramo 3"; }
  else if (precio <= 367600) { base = 7900;  tramo = "Tramo 4"; }
  else                       { base = 0;     tramo = "Sobre techo BBP"; }
  if (verde && base > 0) base = Math.round(base * 1.21); // Bono Verde aprox.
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
  const [precio, setPrecio] = useState(360000);
  const [inicial, setInicial] = useState(20);
  const [plazo, setPlazo] = useState(20);
  const [prepago, setPrepago] = useState(0);
  const [verde, setVerde] = useState(false);
  const [modo, setModo] = useState("MV");

  const r = useMemo(() => {
    const tasa = modo === "MV" ? TEA_MV : TEA_TRAD;
    const iniMonto = precio * (inicial / 100);
    const cierreMonto = precio * COSTO_CIERRE;
    const bono = calcBBP(precio, verde);
    const deudaBruta = precio - iniMonto;
    const deudaNeta = Math.max(deudaBruta - bono.base, 0);
    const sim = amortizar(deudaNeta, tasa, plazo * 12, prepago);

    const avisos = [];
    let critico = false;
    if (modo === "MV" && precio > TECHO_MV) { avisos.push("⚠ Superas el techo MiVivienda (S/464,200): no aplicaría la TREA 4%."); critico = true; }
    if (bono.base === 0 && modo === "MV") avisos.push("⚠ Sobre ~S/367,600 el BBP convencional ya no aplica. Bajar el precio lo activa.");
    if (sim.cuota > SUELDO_TOPE * 0.3) { avisos.push(`⚠ Cuota (${soles(sim.cuota)}) sobre el 30% de S/10,000. Sube inicial/plazo.`); critico = true; }
    if (prepago > 0) avisos.push(`✓ Con prepagos terminas en ~${(sim.meses / 12).toFixed(1)} años (de ${plazo}).`);
    if (bono.base > 0) avisos.push(`✓ El bono baja tu deuda en ${soles(bono.base)} sin costarte nada.`);

    return {
      iniMonto, cierreMonto, bono, deudaNeta,
      efectivo: iniMonto + cierreMonto,
      cuota: sim.cuota, intTot: sim.intTot,
      total: iniMonto + cierreMonto + deudaNeta + sim.intTot,
      avisos, critico,
    };
  }, [precio, inicial, plazo, prepago, verde, modo]);

  return (
    <section className="tool">
      <h2>Paso 3 · Estructura de pago</h2>

      <div className="controls">
        <Range label="Precio del depto" min={300000} max={500000} step={10000}
          value={precio} onChange={setPrecio} fmt={soles} />
        <Range label="Cuota inicial" min={10} max={30} step={1}
          value={inicial} onChange={setInicial} fmt={(v) => `${v}% (${soles(precio * v / 100)})`} />
        <Range label="Plazo (años)" min={10} max={25} step={5}
          value={plazo} onChange={setPlazo} fmt={(v) => v + " años"} />
        <Range label="Prepago extra / año" min={0} max={12000} step={1000}
          value={prepago} onChange={setPrepago} fmt={soles} />
        <label className="check">
          <input type="checkbox" checked={verde} onChange={(e) => setVerde(e.target.checked)} />
          Vivienda sostenible (Bono Verde)
        </label>
      </div>

      <div className="toggle">
        <button className={modo === "MV" ? "active" : ""} onClick={() => setModo("MV")}>MiVivienda · TREA 4%</button>
        <button className={modo === "TR" ? "active" : ""} onClick={() => setModo("TR")}>Tradicional · TEA 7.9%</button>
      </div>

      <div className="metrics two">
        <Metric label="Bono del Buen Pagador" value={r.bono.base > 0 ? "− " + soles(r.bono.base) : "S/0"} hint={r.bono.tramo + (verde && r.bono.base > 0 ? " + verde" : "")} />
        <Metric label="Costos de cierre (~5%)" value={soles(r.cierreMonto)} hint="alcabala, notaría, SUNARP, tasación" />
      </div>

      <div className="metrics two">
        <Metric label="Efectivo que necesitas (inicial + cierre)" value={soles(r.efectivo)} highlight />
        <Metric label="Deuda a financiar (− bono)" value={soles(r.deudaNeta)} />
      </div>

      <div className="metrics">
        <Metric label="Cuota mensual" value={soles(r.cuota)} />
        <Metric label="Intereses totales" value={soles(r.intTot)} />
        <Metric label="Costo total de la casa" value={soles(r.total)} />
      </div>

      {r.avisos.length > 0 && (
        <div className={"alert " + (r.critico ? "alert-warn" : "alert-ok")}>
          {r.avisos.map((a, i) => <div key={i}>{a}</div>)}
        </div>
      )}

      <p className="note">
        BBP por tramos (D.S. 011-2026-VIVIENDA): hasta ~S/27,800 en vivienda baja, S/7,900 en el
        tramo S/248k–367.6k, y no aplica el convencional sobre ~S/367,600. Bono Verde hasta ~S/33,700.
        Costos de cierre al 5%. TREA 4% promocional (confirmar vigencia), sin seguros. La simulación
        vinculante la da el banco/MiVivienda. Verificar antes de decidir.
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
