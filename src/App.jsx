import { useState, useEffect } from "react";
import { PlanProvider } from "./context/PlanContext.jsx";
import Wizard from "./components/Wizard.jsx";
import "./styles.css";

export default function App() {
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  return (
    <PlanProvider>
      <div className="bg-fixed" aria-hidden="true" />
      <main className="app">
        <header className="hero">
          <button className="theme-btn" onClick={() => setDark(d => !d)} aria-label="Cambiar tema">
            {dark ? "☀" : "☾"}
          </button>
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
