export const advisorContent = {
  step1: {
    que: "Calcula cuánto puedes pedir prestado según tu ingreso y qué distritos entran en ese rango de precio.",
    variables: [
      { nombre: "Sueldo mensual", detalle: "Cada S/500 adicionales amplían el alcance ~S/30k en precio del inmueble." },
      { nombre: "Cuota / ingreso", detalle: "Ratio prudente: 25–28%. Subir a 30% aumenta el préstamo pero reduce tu colchón mensual." },
      { nombre: "Metros buscados", detalle: "Precio total = precio/m² × metros. Bajar 10m² puede abrir un distrito fuera de rango." },
      { nombre: "Cuota inicial", detalle: "Más inicial = menor deuda y menor cuota mensual. También afecta el precio objetivo." },
    ],
    consejo: (plan) =>
      plan.tasaPaso1 === "MV"
        ? "Con MiVivienda (TREA 4%) tu capacidad sube notablemente. Confirma vigencia antes de comprometerte."
        : "Activa el toggle MiVivienda para ver cómo cambia tu alcance si calificas al crédito preferencial.",
  },
  step2: {
    que: "Muestra el ahorro real en soles según la etapa de obra en que compras. A más descuento, mayor espera y riesgo.",
    variables: [
      { nombre: "Etapa elegida", detalle: "Haz clic en una tarjeta para seleccionarla. El precio con descuento fluirá al Paso 3." },
      { nombre: "Riesgo", detalle: "Más barras = más riesgo de atraso. Verifica proyectos entregados de la inmobiliaria." },
    ],
    consejo: (_plan) =>
      "En pozo: verifica en SUNARP que el terreno no tenga hipotecas ni cargas antes de firmar. Pide el número de partida.",
  },
  step3: {
    que: "Calcula cuánto efectivo necesitas el día del cierre, tu cuota mensual y el costo total de la vivienda.",
    variables: [
      { nombre: "Cuota inicial", detalle: "Cada 5% adicional reduce los intereses totales en decenas de miles de soles." },
      { nombre: "Plazo", detalle: "A 15 años la cuota sube ~35% vs 25 años, pero el interés total cae casi a la mitad." },
      { nombre: "Prepago anual", detalle: "Incluso S/5,000/año puede acortar el crédito 4–5 años y ahorrar intereses." },
      { nombre: "MiVivienda vs Tradicional", detalle: "La diferencia entre 4% y 7.9% a 20 años puede superar S/100,000 en intereses." },
    ],
    consejo: (plan) => {
      const precio = plan.precioConDescuento ?? plan.precioObjetivo ?? 0;
      if (plan.modo === "MV" && precio > 464200)
        return "Superas el techo MiVivienda (S/464,200). A este precio solo aplica crédito tradicional. Negocia más descuento en el Paso 2.";
      if (plan.modo === "MV" && precio > 367600)
        return "El BBP convencional no aplica sobre S/367,600. Bajar el precio o el descuento del Paso 2 puede activarlo.";
      if (plan.modo === "MV" && precio <= 367600 && precio > 0)
        return "El Bono del Buen Pagador reduce tu deuda sin costo extra. Mantén el precio bajo S/367,600 para conservarlo.";
      return "MiVivienda TREA 4% puede ahorrar más que cualquier otra palanca. Si calificas, es la primera decisión que tomar.";
    },
  },
};
