import { IVA_RATE } from "@/lib/constants";

/** Line being edited. Numbers are kept as typed, so "1," or "" are not lost */
export interface LineaForm {
  id: string;
  concepto: string;
  cantidad: string;
  precio_unitario: string;
}

export interface LineaValida {
  concepto: string;
  cantidad: number;
  precio_unitario: number;
}

/** Rounds to cents from the decimal text, like PostgreSQL NUMERIC(10, 2) */
export function redondear(importe: number): number {
  if (Math.abs(importe) < 0.001) return 0;
  return Number(`${Math.round(Number(`${importe}e2`))}e-2`);
}

export function totalLinea(linea: {
  cantidad: number;
  precio_unitario: number;
}): number {
  return redondear(linea.cantidad * linea.precio_unitario);
}

export function calcularTotales(
  lineas: Array<{ cantidad: number; precio_unitario: number }>,
) {
  const subtotal = redondear(
    lineas.reduce((sum, linea) => sum + totalLinea(linea), 0),
  );
  const iva = redondear(subtotal * IVA_RATE);
  return { subtotal, iva, total: redondear(subtotal + iva) };
}

export function nuevaLinea(): LineaForm {
  return {
    id: crypto.randomUUID(),
    concepto: "",
    cantidad: "1",
    precio_unitario: "",
  };
}

export function lineaAFormulario(
  linea: LineaValida & { id: string },
): LineaForm {
  return {
    id: linea.id,
    concepto: linea.concepto,
    cantidad: String(linea.cantidad),
    precio_unitario: String(linea.precio_unitario),
  };
}

export function lineaANumeros(linea: LineaForm) {
  return {
    cantidad: Number(linea.cantidad) || 0,
    precio_unitario: Number(linea.precio_unitario) || 0,
  };
}

/** Fields still missing in a line. An untouched line is ignored */
export function camposPendientes(linea: LineaForm) {
  const { cantidad, precio_unitario } = lineaANumeros(linea);
  const sinTocar = !linea.concepto.trim() && precio_unitario === 0;
  return {
    sinTocar,
    concepto: !linea.concepto.trim(),
    cantidad: cantidad <= 0,
    precio: precio_unitario <= 0,
  };
}

/** Reports incomplete lines instead of dropping them */
export function validarLineas(
  lineas: LineaForm[],
): { lineas: LineaValida[]; error: null } | { lineas: null; error: string } {
  const validas: LineaValida[] = [];
  const problemas: string[] = [];

  lineas.forEach((linea, index) => {
    const pendientes = camposPendientes(linea);
    if (pendientes.sinTocar) return;

    const faltan = [
      pendientes.concepto && "el concepto",
      pendientes.cantidad && "la cantidad",
      pendientes.precio && "el precio",
    ].filter(Boolean);

    if (faltan.length > 0) {
      problemas.push(`línea ${index + 1}: falta ${faltan.join(" y ")}`);
      return;
    }
    validas.push({ concepto: linea.concepto, ...lineaANumeros(linea) });
  });

  if (problemas.length > 0) {
    return {
      lineas: null,
      error: `Completa o elimina las líneas pendientes (${problemas.join("; ")}).`,
    };
  }
  if (validas.length === 0) {
    return { lineas: null, error: "Añade al menos una línea con concepto y precio." };
  }
  return { lineas: validas, error: null };
}
