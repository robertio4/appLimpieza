import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { EstadoFactura, EstadoPresupuesto, EstadoTrabajo } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Formats a number as currency in euros (€)
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

/**
 * Formats a date string to Spanish locale (dd/mm/yyyy)
 */
export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Local date as "YYYY-MM-DD", for date inputs. toISOString() would use UTC */
export function toDateInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local date and time as "YYYY-MM-DDTHH:mm", for datetime-local inputs */
export function toDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${toDateInputValue(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Parses an amount typed the Spanish way: "1.234,56", "1.234" and "42,5", but
 * also "42.5". Returns NaN if it is not a valid amount.
 */
export function parseImporte(value: string): number {
  const text = value.replace(/[\s€]/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(text) || /^\d+,\d+$/.test(text)) {
    return Number(text.replace(/\./g, "").replace(",", "."));
  }
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN;
}

/** Black or white, whichever reads better on the given #RRGGBB background */
export function getReadableTextColor(background: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(background.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05) >= 4.5 ? "#ffffff" : "#171717";
}

/**
 * Invoice status badge styles
 */
export const estadoBadgeStyles: Record<EstadoFactura, string> = {
  borrador: "text-slate-900 border border-slate-400 shadow-sm",
  enviada: "text-blue-900 border border-blue-400 shadow-sm",
  pagada: "text-green-900 border border-green-400 shadow-sm",
};

/**
 * Invoice status background colors
 */
export const estadoBadgeColors: Record<EstadoFactura, string> = {
  borrador: "#D1D5DB",  // Gris
  enviada: "#93C5FD",   // Azul claro
  pagada: "#86EFAC",    // Verde claro
};

/**
 * Invoice status labels in Spanish
 */
export const estadoLabels: Record<EstadoFactura, string> = {
  borrador: "Borrador",
  enviada: "Enviada",
  pagada: "Pagada",
};

/**
 * Presupuesto status badge styles
 */
export const estadoPresupuestoBadgeStyles: Record<EstadoPresupuesto, string> = {
  pendiente: "text-orange-900 border border-orange-400 shadow-sm",
  aceptado: "text-green-900 border border-green-400 shadow-sm",
  rechazado: "text-red-900 border border-red-400 shadow-sm",
  expirado: "text-slate-900 border border-slate-400 shadow-sm",
};

/**
 * Presupuesto status background colors
 */
export const estadoPresupuestoBadgeColors: Record<EstadoPresupuesto, string> = {
  pendiente: "#FDB462",  // Naranja
  aceptado: "#86EFAC",   // Verde claro
  rechazado: "#FCA5A5",  // Rojo claro
  expirado: "#CBD5E1",   // Gris azulado
};

/**
 * Presupuesto status labels in Spanish
 */
export const estadoPresupuestoLabels: Record<EstadoPresupuesto, string> = {
  pendiente: "Pendiente",
  aceptado: "Aceptado",
  rechazado: "Rechazado",
  expirado: "Expirado",
};

/**
 * Check if a presupuesto has expired. It is still valid on fecha_validez itself
 */
export function isPresupuestoExpired(fechaValidez: string): boolean {
  return fechaValidez.slice(0, 10) < toDateInputValue(new Date());
}

/**
 * Trabajo status badge styles
 */
export const estadoTrabajoBadgeStyles: Record<EstadoTrabajo, string> = {
  pendiente: "bg-amber-100 text-amber-700",
  en_progreso: "bg-blue-100 text-blue-700",
  completado: "bg-green-100 text-green-700",
  cancelado: "bg-neutral-100 text-neutral-700",
};

/**
 * Trabajo status labels in Spanish
 */
export const estadoTrabajoLabels: Record<EstadoTrabajo, string> = {
  pendiente: "Pendiente",
  en_progreso: "En Progreso",
  completado: "Completado",
  cancelado: "Cancelado",
};
