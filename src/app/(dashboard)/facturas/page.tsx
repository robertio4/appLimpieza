// Server Component – data is fetched here and passed to the interactive client layer
export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import {
  getFacturas,
  getClientes,
  getAvailableMonthsFacturas,
} from "@/lib/actions/facturas";
import { estadoLabels } from "@/lib/utils";
import type { EstadoFactura } from "@/types/database";
import { FacturasClient } from "@/components/facturas/FacturasClient";

export const metadata: Metadata = {
  title: "Facturas | App Limpieza",
  description: "Gestión de facturas",
};

interface FacturasPageProps {
  searchParams: Promise<{ estado?: string }>;
}

export default async function FacturasPage({
  searchParams,
}: FacturasPageProps) {
  const { estado } = await searchParams;
  const initialEstado =
    estado && estado in estadoLabels ? (estado as EstadoFactura) : null;

  const [facturasResult, clientesResult, mesesResult] = await Promise.all([
    getFacturas(),
    getClientes(),
    getAvailableMonthsFacturas(),
  ]);

  return (
    <FacturasClient
      key={initialEstado ?? "all"}
      initialEstado={initialEstado}
      initialError={facturasResult.success ? null : facturasResult.error}
      initialFacturas={facturasResult.success ? facturasResult.data : []}
      initialClientes={clientesResult.success ? clientesResult.data : []}
      initialAvailableMonths={mesesResult.success ? mesesResult.data : []}
    />
  );
}
