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
