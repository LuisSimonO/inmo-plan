import { PlanProvider } from "./context/PlanContext.jsx";
import Wizard from "./components/Wizard.jsx";
import "./styles.css";

export default function App() {
  return (
    <PlanProvider>
      <main className="app">
        <header className="hero">
          <h1>Plan de compra de inmueble · Lima</h1>
          <p>Tres herramientas para decidir dónde comprar, cómo conseguir el mejor descuento
            y cómo estructurar el pago para gastar lo menos posible.
            Datos referenciales 2026 — verificar antes de decidir.</p>
        </header>
        <Wizard />
        <footer className="foot">
          Herramienta referencial. No sustituye asesoría legal, tributaria ni de crédito profesional en Perú.
          Cifras volátiles (tasas, bonos, precios, UIT) — verificar en SBS, Fondo MiVivienda, SUNARP, SUNAT y MEF al decidir.
        </footer>
      </main>
    </PlanProvider>
  );
}
