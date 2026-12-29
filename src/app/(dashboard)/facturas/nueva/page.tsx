"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LineasEditor } from "@/components/documentos/LineasEditor";
import { ErrorMessage } from "@/components/ui/error-message";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createFactura,
  getClientes,
  getNextNumeroFactura,
} from "@/lib/actions/facturas";
import { toDateInputValue } from "@/lib/utils";
import { nuevaLinea, validarLineas, type LineaForm } from "@/lib/lineas";
import type { Cliente } from "@/types/database";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function NuevaFacturaPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [numeroFactura, setNumeroFactura] = useState<string>("");

  // Form fields
  const [clienteId, setClienteId] = useState<string>("");
  const [fecha, setFecha] = useState<string>(
    toDateInputValue(new Date()),
  );
  const [fechaVencimiento, setFechaVencimiento] = useState<string>("");
  const [notas, setNotas] = useState<string>("");
  const [lineas, setLineas] = useState<LineaForm[]>([
    nuevaLinea(),
  ]);
  const [mostrarErrores, setMostrarErrores] = useState(false);

  const loadInitialData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [clientesResult, numeroResult] = await Promise.all([
        getClientes(),
        getNextNumeroFactura(),
      ]);

      if (clientesResult.success) {
        setClientes(clientesResult.data);
      }
      if (numeroResult.success) {
        setNumeroFactura(numeroResult.data);
      }
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!clienteId) {
      setError("Debes seleccionar un cliente");
      return;
    }

    const { lineas: lineasValidas, error: lineasError } = validarLineas(lineas);
    if (lineasError !== null) {
      setMostrarErrores(true);
      setError(lineasError);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await createFactura({
        cliente_id: clienteId,
        fecha,
        fecha_vencimiento: fechaVencimiento || undefined,
        notas: notas || undefined,
        lineas: lineasValidas,
      });

      if (result.success) {
        router.push(`/facturas/${result.data.id}`);
      } else {
        setError(result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoadingData) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-neutral-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.back()}
          aria-label="Volver"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Nueva Factura</h1>
          <p className="text-neutral-600">
            {numeroFactura && `Número: ${numeroFactura}`}
          </p>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <ErrorMessage>{error}</ErrorMessage>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="rounded-lg border border-neutral-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-neutral-900 mb-4">
            Información básica
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cliente">Cliente *</Label>
              <Select value={clienteId} onValueChange={setClienteId}>
                <SelectTrigger id="cliente">
                  <SelectValue placeholder="Selecciona un cliente" />
                </SelectTrigger>
                <SelectContent>
                  {clientes.length === 0 ? (
                    <SelectItem value="none" disabled>
                      No hay clientes registrados
                    </SelectItem>
                  ) : (
                    clientes.map((cliente) => (
                      <SelectItem key={cliente.id} value={cliente.id}>
                        {cliente.nombre}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fecha">Fecha factura *</Label>
              <Input
                id="fecha"
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fechaVencimiento">Fecha vencimiento</Label>
              <Input
                id="fechaVencimiento"
                type="date"
                value={fechaVencimiento}
                onChange={(e) => setFechaVencimiento(e.target.value)}
              />
            </div>
          </div>
        </div>

        <LineasEditor
          titulo="Líneas de factura"
          lineas={lineas}
          onChange={setLineas}
          mostrarErrores={mostrarErrores}
        />

        {/* Notes */}
        <div className="rounded-lg border border-neutral-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-neutral-900 mb-4">Notas</h2>
          <Textarea
            aria-label="Notas"
            placeholder="Notas adicionales para la factura..."
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={3}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Crear Factura
          </Button>
        </div>
      </form>
    </div>
  );
}
