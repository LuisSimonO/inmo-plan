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
