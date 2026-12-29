import type { FacturaCompleta, PresupuestoCompleto } from "@/types/database";

// The PDF library is heavy (~500 kB), so it is only loaded when a PDF is needed

export async function createFacturaPdf(factura: FacturaCompleta) {
  const [{ pdf }, { FacturaPDF }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/facturas/FacturaPDF"),
  ]);
  return pdf(<FacturaPDF factura={factura} />).toBlob();
}

export async function createPresupuestoPdf(presupuesto: PresupuestoCompleto) {
  const [{ pdf }, { PresupuestoPDF }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/presupuestos/PresupuestoPDF"),
  ]);
  return pdf(<PresupuestoPDF presupuesto={presupuesto} />).toBlob();
}
