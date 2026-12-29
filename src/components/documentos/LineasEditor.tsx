"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IVA_PERCENTAGE } from "@/lib/constants";
import {
  calcularTotales,
  camposPendientes,
  lineaANumeros,
  nuevaLinea,
  totalLinea,
  type LineaForm,
} from "@/lib/lineas";
import { cn, formatCurrency } from "@/lib/utils";

interface LineasEditorProps {
  titulo: string;
  lineas: LineaForm[];
  onChange: (lineas: LineaForm[]) => void;
  /** Marks the missing fields, once the user has tried to save */
  mostrarErrores: boolean;
}

const labelStyles = "text-xs text-neutral-500 md:sr-only";
const invalidStyles = "aria-[invalid=true]:border-red-500";

function ajustarAltura(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

export function LineasEditor({
  titulo,
  lineas,
  onChange,
  mostrarErrores,
}: LineasEditorProps) {
  const { subtotal, iva, total } = calcularTotales(lineas.map(lineaANumeros));

  const cambiar = (id: string, cambios: Partial<LineaForm>) =>
    onChange(lineas.map((l) => (l.id === id ? { ...l, ...cambios } : l)));

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-lg font-semibold text-neutral-900">{titulo}</h2>
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange([...lineas, nuevaLinea()])}
        >
          <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
          Añadir línea
        </Button>
      </div>

      <div className="space-y-4">
        <div
          className="hidden md:grid grid-cols-12 gap-2 px-2 text-sm font-medium text-neutral-600"
          aria-hidden="true"
        >
          <div className="col-span-5">Concepto</div>
          <div className="col-span-2 text-right">Cantidad</div>
          <div className="col-span-2 text-right">Precio</div>
          <div className="col-span-2 text-right">Total</div>
          <div className="col-span-1"></div>
        </div>

        {lineas.map((linea, index) => {
          const pendientes = camposPendientes(linea);
          const marcar = mostrarErrores && !pendientes.sinTocar;
          return (
            <div
              key={linea.id}
              role="group"
              aria-label={`Línea ${index + 1}`}
              className="grid grid-cols-2 md:grid-cols-12 gap-2 items-start p-2 bg-neutral-50 rounded-lg"
            >
              <div className="col-span-2 md:col-span-5 space-y-1 md:space-y-0">
                <Label htmlFor={`concepto-${linea.id}`} className={labelStyles}>
                  Concepto
                </Label>
                <Textarea
                  id={`concepto-${linea.id}`}
                  ref={ajustarAltura}
                  rows={1}
                  placeholder="Descripción del servicio..."
                  value={linea.concepto}
                  onChange={(e) => {
                    ajustarAltura(e.target);
                    cambiar(linea.id, { concepto: e.target.value });
                  }}
                  aria-invalid={marcar && pendientes.concepto}
                  className={cn(
                    "resize-none overflow-hidden min-h-[38px] bg-white",
                    invalidStyles,
                  )}
                />
              </div>
              <div className="md:col-span-2 space-y-1 md:space-y-0">
                <Label htmlFor={`cantidad-${linea.id}`} className={labelStyles}>
                  Cantidad
                </Label>
                <Input
                  id={`cantidad-${linea.id}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={linea.cantidad}
                  onChange={(e) =>
                    cambiar(linea.id, { cantidad: e.target.value })
                  }
                  aria-invalid={marcar && pendientes.cantidad}
                  className={cn("text-right bg-white", invalidStyles)}
                />
              </div>
              <div className="md:col-span-2 space-y-1 md:space-y-0">
                <Label htmlFor={`precio-${linea.id}`} className={labelStyles}>
                  Precio unitario
                </Label>
                <Input
                  id={`precio-${linea.id}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  placeholder="0,00"
                  value={linea.precio_unitario}
                  onChange={(e) =>
                    cambiar(linea.id, { precio_unitario: e.target.value })
                  }
                  aria-invalid={marcar && pendientes.precio}
                  className={cn("text-right bg-white", invalidStyles)}
                />
              </div>
              <div className="md:col-span-2 flex h-9 items-center justify-start md:justify-end px-2 font-medium tabular-nums">
                <span className="sr-only">Total de la línea: </span>
                {formatCurrency(totalLinea(lineaANumeros(linea)))}
              </div>
              <div className="md:col-span-1 flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={() =>
                    onChange(lineas.filter((l) => l.id !== linea.id))
                  }
                  disabled={lineas.length === 1}
                  aria-label={`Eliminar línea ${index + 1}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex justify-end">
        <div className="w-full md:w-72 space-y-2">
          <div className="flex justify-between px-3 py-2 bg-neutral-50 rounded">
            <span className="text-neutral-600">Subtotal</span>
            <span className="font-medium">{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex justify-between px-3 py-2 bg-neutral-50 rounded">
            <span className="text-neutral-600">IVA ({IVA_PERCENTAGE}%)</span>
            <span className="font-medium">{formatCurrency(iva)}</span>
          </div>
          <div className="flex justify-between px-3 py-3 bg-neutral-900 text-white rounded">
            <span className="font-semibold">Total</span>
            <span className="font-bold text-lg">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
