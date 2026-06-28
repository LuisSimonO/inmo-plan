import { useState, useMemo } from "react";

// Paso 1 — Selección de distrito.
// Cruza precio/m² (Urbania abr. 2026) con seguridad, cercanía comercial/educativa
// y la capacidad de compra del usuario (sueldo, ratio cuota/ingreso, metros).
// Datos referenciales — verificar antes de decidir.

const DISTRITOS = [
  { n: "San Miguel",   p: 6115, seg: 4, cerc: 5, tier: "Lima Moderna", t: "Plaza San Miguel, UNMSM/PUCP cerca, malecón" },
  { n: "Pueblo Libre", p: 6270, seg: 4, cerc: 4, tier: "Lima Moderna", t: "Tranquilo, familiar, museos y universidades" },
  { n: "Lince",        p: 6400, seg: 3, cerc: 5, tier: "Lima Moderna", t: "Muy central, conectividad, en alza" },
  { n: "Surquillo",    p: 6817, seg: 3, cerc: 5, tier: "Lima Moderna", t: "Pegado a Miraflores/San Isidro, precio menor" },
  { n: "La Molina",    p: 7200, seg: 5, cerc: 4, tier: "Lima Top",     t: "Seguro, verde, casas; el más accesible de Lima Top" },
  { n: "Magdalena",    p: 7326, seg: 4, cerc: 4, tier: "Lima Moderna", t: "Revalorización alta (+6.3%), ordenado, costanera" },
  { n: "Jesús María",  p: 7711, seg: 4, cerc: 4, tier: "Lima Moderna", t: "Campo de Marte, céntrico, muy pedido" },
];

const TEA_REFERENCIAL = 0.079; // tradicional ~7.9% (mercado 2026)
const PLAZO_MESES = 300;       // 25 años
const RATIO_INICIAL = 0.85;    // inmueble objetivo = préstamo / (1 - inicial%)

const soles = (n) => "S/" + Math.round(n).toLocaleString("en-US");
const dots = (v) => "●".repeat(v) + "○".repeat(5 - v);

export default function DistritoSelector() {
  const [sueldo, setSueldo] = useState(9000);
  const [ratio, setRatio] = useState(28);
  const [m2, setM2] = useState(70);

  const { prestamo, objetivo, cuota } = useMemo(() => {
    const cuota = sueldo * (ratio / 100);
    const mr = TEA_REFERENCIAL / 12;
    const prestamo = (cuota * (1 - Math.pow(1 + mr, -PLAZO_MESES))) / mr;
    return { prestamo, objetivo: prestamo / RATIO_INICIAL, cuota };
  }, [sueldo, ratio, m2]);

  return (
    <section className="tool">
      <h2>Paso 1 · Distrito óptimo</h2>

      <div className="controls">
        <Range label="Sueldo mensual" min={8500} max={10000} step={500}
          value={sueldo} onChange={setSueldo} fmt={soles} />
        <Range label="Cuota / ingreso" min={25} max={30} step={1}
          value={ratio} onChange={setRatio} fmt={(v) => v + "%"} />
        <Range label="Metros buscados" min={55} max={90} step={5}
          value={m2} onChange={setM2} fmt={(v) => v + " m²"} />
      </div>

      <div className="metrics">
        <Metric label="Préstamo estimado" value={soles(prestamo)} />
        <Metric label="Inmueble objetivo (+15% inicial)" value={soles(objetivo)} />
        <Metric label="Cuota mensual aprox." value={soles(cuota)} />
      </div>

      <div className="cards">
        {DISTRITOS.map((d) => {
          const precioTotal = d.p * m2;
          const alcanza = precioTotal <= objetivo;
          return (
            <article className="card" key={d.n}>
              <div className="card-head">
                <strong>{d.n}</strong>
                <span className={"tier " + (d.tier === "Lima Top" ? "tier-top" : "tier-mod")}>{d.tier}</span>
              </div>
              <p className="desc">{d.t}</p>
              <div className="row"><span>Seguridad/orden</span><span>{dots(d.seg)}</span></div>
              <div className="row"><span>Cercanía com./edu.</span><span>{dots(d.cerc)}</span></div>
              <div className="unit">S/{d.p.toLocaleString("en-US")}/m² · {m2}m²</div>
              <div className="price">{soles(precioTotal)}</div>
              <span className={"badge " + (alcanza ? "ok" : "warn")}>
                {alcanza ? "Dentro de alcance" : "Sobre tu rango"}
              </span>
            </article>
          );
        })}
      </div>

      <p className="note">
        Precio/m² ref. Urbania abr. 2026. Seguridad y cercanía son valoraciones cualitativas
        para orientar — verifica en campo. Cálculo a TEA {(TEA_REFERENCIAL * 100).toFixed(1)}%, 25 años;
        con MiVivienda (TREA 4%) la cuota baja. Verificar antes de decidir.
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
