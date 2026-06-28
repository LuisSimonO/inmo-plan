import { useEffect } from "react";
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

  useEffect(() => {
    if (plan.descuentoPct !== null && plan.precioObjetivo !== null) {
      const updated = Math.round(plan.precioObjetivo * (1 - plan.descuentoPct / 100));
      if (updated !== plan.precioConDescuento) {
        updatePlan({ precioConDescuento: updated });
      }
    }
  }, [plan.precioObjetivo, plan.descuentoPct]); // eslint-disable-line react-hooks/exhaustive-deps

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
