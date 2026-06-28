import { createContext, useCallback, useContext, useState } from "react";

const initialPlan = {
  // Step 1 inputs
  sueldo: 9000,
  ratio: 28,
  m2: 70,
  inicial: 20,
  tasaPaso1: "TR",          // "MV" | "TR"
  // Step 1 outputs (written reactively by DistritoSelector)
  distritoIndex: null,      // number | null
  distritoNombre: null,     // string | null
  prestamo: null,
  precioObjetivo: null,
  cuota: null,
  // Step 2 outputs
  etapaIndex: null,         // number | null
  etapaNombre: null,        // string | null
  descuentoPct: null,
  precioConDescuento: null,
  // Step 3 inputs
  plazo: 20,
  prepago: 0,
  verde: false,
  modo: "MV",               // "MV" | "TR"
};

const PlanContext = createContext(null);

export function PlanProvider({ children }) {
  const [plan, setPlan] = useState(initialPlan);
  const updatePlan = useCallback(
    (patch) => setPlan((prev) => ({ ...prev, ...patch })),
    []
  );
  return (
    <PlanContext.Provider value={{ plan, updatePlan }}>
      {children}
    </PlanContext.Provider>
  );
}

export function usePlan() {
  return useContext(PlanContext);
}
