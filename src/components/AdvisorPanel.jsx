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
