import { useState } from "react";
import StepperNav       from "./StepperNav.jsx";
import WizardLayout     from "./WizardLayout.jsx";
import ContextPanel     from "./ContextPanel.jsx";
import AdvisorPanel     from "./AdvisorPanel.jsx";
import StepFooter       from "./StepFooter.jsx";
import DistritoSelector from "./DistritoSelector.jsx";
import DescuentoEtapas  from "./DescuentoEtapas.jsx";
import EstructuraPago   from "./EstructuraPago.jsx";

const STEP_COMPONENTS = {
  1: DistritoSelector,
  2: DescuentoEtapas,
  3: EstructuraPago,
};

export default function Wizard() {
  const [activeStep, setActiveStep]       = useState(1);
  const [completedSteps, setCompletedSteps] = useState(new Set());

  function goTo(step) { setActiveStep(step); }

  function handleNext() {
    setCompletedSteps((prev) => new Set([...prev, activeStep]));
    setActiveStep((s) => Math.min(s + 1, 3));
  }

  function handlePrev() {
    setActiveStep((s) => Math.max(s - 1, 1));
  }

  const ActiveTool = STEP_COMPONENTS[activeStep];

  return (
    <div className="wizard">
      <StepperNav
        activeStep={activeStep}
        completedSteps={completedSteps}
        onStepClick={goTo}
      />
      <WizardLayout
        contextSlot={<ContextPanel activeStep={activeStep} />}
        toolSlot={
          <>
            <ActiveTool />
            <StepFooter activeStep={activeStep} onPrev={handlePrev} onNext={handleNext} />
          </>
        }
        advisorSlot={<AdvisorPanel activeStep={activeStep} />}
      />
    </div>
  );
}
