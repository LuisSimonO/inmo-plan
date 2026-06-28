import { useState } from "react";

// Paso 2 — Estrategia de descuento.
// Descuento esperado vs. riesgo según la etapa de obra en que se compra (preventa → entrega).
// Rangos referenciales de mercado: preventa 8–15%, lista→cierre 5–12%.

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
const bars = (v) => "▰".repeat(v) + "▱".repeat(5 - v);

export default function DescuentoEtapas() {
  const [precio, setPrecio] = useState(360000);

  return (
    <section className="tool">
      <h2>Paso 2 · Mejor descuento</h2>

      <div className="controls">
        <label className="range">
          <span className="range-label">Precio del depto (entrega)</span>
          <input type="range" min={350000} max={500000} step={10000}
            value={precio} onChange={(e) => setPrecio(Number(e.target.value))} />
          <span className="range-out">{soles(precio)}</span>
        </label>
      </div>

      <div className="cards">
        {ETAPAS.map((e) => {
          const ahMin = (precio * e.dmin) / 100;
          const ahMax = (precio * e.dmax) / 100;
          return (
            <article className="card" key={e.n}>
              <div className="card-head"><strong>{e.n}</strong></div>
              <p className="desc">{e.t}</p>
              <div className="sub">Descuento</div>
              <div className="big">{e.dmin}–{e.dmax}%</div>
              <div className="sub">Ahorro estimado</div>
              <div className="big ok-text">{soles(ahMin)} – {soles(ahMax)}</div>
              <div className="row"><span>Riesgo</span><span>{bars(e.riesgo)}</span></div>
            </article>
          );
        })}
      </div>

      <div className="panel">
        <strong>Tácticas para sumar descuento</strong>
        <ul className="tactics">
          {TACTICAS.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </div>

      <p className="note">
        Rangos referenciales (preventa 8–15%; lista→cierre 5–12%). A más descuento, más riesgo de
        atraso: verifica que la inmobiliaria tenga proyectos entregados, terreno en SUNARP sin cargas
        y contrato con penalidad por atraso. Verificar antes de decidir.
      </p>
    </section>
  );
}
