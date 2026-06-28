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
