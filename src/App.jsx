import DistritoSelector from "./components/DistritoSelector.jsx";
import DescuentoEtapas from "./components/DescuentoEtapas.jsx";
import EstructuraPago from "./components/EstructuraPago.jsx";
import "./styles.css";

// Orquestador del plan de compra. Los 3 pasos son secuenciales pero independientes:
// 1) ¿Dónde? (distrito según capacidad)  ->  define el precio objetivo
// 2) ¿Cómo comprar barato? (etapa de obra) -> define el descuento sobre ese precio
// 3) ¿Cómo pagar lo menos posible? (estructura) -> tasa + bono + cierre + prepago
// Próximo paso (Claude Code): pasar el "precio objetivo" del Paso 1 al 2 y 3 vía estado global.

export default function App() {
  return (
    <main className="app">
      <header className="hero">
        <h1>Plan de compra de inmueble · Lima</h1>
        <p>Tres herramientas para decidir dónde comprar, cómo conseguir el mejor descuento y cómo estructurar el pago para gastar lo menos posible. Datos referenciales 2026 — verificar antes de decidir.</p>
      </header>

      <DistritoSelector />
      <DescuentoEtapas />
      <EstructuraPago />

      <footer className="foot">
        Herramienta referencial. No sustituye asesoría legal, tributaria ni de crédito profesional en Perú.
        Cifras volátiles (tasas, bonos, precios, UIT) — verificar en SBS, Fondo MiVivienda, SUNARP, SUNAT y MEF al decidir.
      </footer>
    </main>
  );
}
