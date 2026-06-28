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
