export default function WizardLayout({ contextSlot, toolSlot, advisorSlot }) {
  return (
    <div className="wizard-layout">
      <div className="wizard-context">{contextSlot}</div>
      <div className="wizard-center">{toolSlot}</div>
      <div className="wizard-advisor">{advisorSlot}</div>
    </div>
  );
}
