"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  getPresupuestos,
  getPresupuestosByFilters,
  deletePresupuesto,
  updateEstadoPresupuesto,
  getPresupuestoCompleto,
  convertPresupuestoToFactura,
  duplicatePresupuesto,
  getAvailableMonthsPresupuestos,
} from "@/lib/actions/presupuestos";
import { useConfirm } from "@/hooks/use-confirm";
import { ErrorMessage } from "@/components/ui/error-message";
import { openGmailTab, openInGmail } from "@/lib/gmail";
import { createPresupuestoPdf } from "@/lib/documento-pdf";
import { downloadFile } from "@/lib/download";
import {
  formatCurrency,
  formatDate,
  estadoPresupuestoBadgeStyles,
  estadoPresupuestoBadgeColors,
  estadoPresupuestoLabels,
  isPresupuestoExpired,
} from "@/lib/utils";
import { DATOS_EMPRESA } from "@/lib/constants";
import type {
  PresupuestoConCliente,
  Cliente,
  EstadoPresupuesto,
} from "@/types/database";
import {
  Plus,
  Filter,
  X,
  MoreHorizontal,
  Eye,
  Download,
  Mail,
  XCircle,
  Trash2,
  Loader2,
  FileText,
  Copy,
  AlertTriangle,
  Clock,
  CircleCheck,
  Ban,
  CalendarX,
} from "lucide-react";

// --------------------------------------------------------------------------
// Props
// --------------------------------------------------------------------------

interface PresupuestosClientProps {
  initialPresupuestos: PresupuestoConCliente[];
  initialClientes: Cliente[];
  initialAvailableMonths: string[];
  initialError: string | null;
}

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

export function PresupuestosClient({
  initialPresupuestos,
  initialClientes,
  initialAvailableMonths,
  initialError,
}: PresupuestosClientProps) {
  const router = useRouter();
  const [presupuestos, setPresupuestos] =
    useState<PresupuestoConCliente[]>(initialPresupuestos);
  const [clientes] = useState<Cliente[]>(initialClientes);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const { confirm, confirmDialog } = useConfirm();
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  // Filters
  const [availableMonths, setAvailableMonths] = useState<string[]>(
    initialAvailableMonths,
  );
  const [filterYear, setFilterYear] = useState("all");
  const [filterPeriodType, setFilterPeriodType] = useState<
    "month" | "quarter" | "year"
  >("month");
  const [filterMonth, setFilterMonth] = useState("all");
  const [filterQuarter, setFilterQuarter] = useState("1");
  const [filterEstado, setFilterEstado] = useState("");
  const [filterCliente, setFilterCliente] = useState("");
  const didSkipInitialFetch = useRef(false);

  // --------------------------------------------------------------------------
  // Derived state
  // --------------------------------------------------------------------------

  const availableYears = useMemo(
    () =>
      Array.from(new Set(availableMonths.map((ym) => ym.split("-")[0]))).sort(
        (a, b) => Number(b) - Number(a),
      ),
    [availableMonths],
  );

  const monthsForYear = useMemo(
    () =>
      availableMonths
        .filter((ym) => ym.startsWith(filterYear))
        .map((ym) => {
          const month = parseInt(ym.split("-")[1]);
          const date = new Date(parseInt(filterYear), month - 1);
          const monthName = new Intl.DateTimeFormat("es-ES", {
            month: "long",
          }).format(date);
          return {
            value: month.toString(),
            label: monthName.charAt(0).toUpperCase() + monthName.slice(1),
          };
        })
        .sort((a, b) => Number(a.value) - Number(b.value)),
    [availableMonths, filterYear],
  );

  const { filterStartDate, filterEndDate } = useMemo(() => {
    if (!filterYear || filterYear === "all") {
      return { filterStartDate: "", filterEndDate: "" };
    }
    const year = parseInt(filterYear);
    if (filterPeriodType === "year") {
      return {
        filterStartDate: `${year}-01-01`,
        filterEndDate: `${year}-12-31`,
      };
    } else if (filterPeriodType === "quarter") {
      const quarter = parseInt(filterQuarter);
      const startMonth = (quarter - 1) * 3 + 1;
      const endMonth = startMonth + 2;
      const lastDay = new Date(year, endMonth, 0).getDate();
      return {
        filterStartDate: `${year}-${String(startMonth).padStart(2, "0")}-01`,
        filterEndDate: `${year}-${String(endMonth).padStart(2, "0")}-${lastDay}`,
      };
    } else {
      if (filterMonth === "all") {
        return {
          filterStartDate: `${year}-01-01`,
          filterEndDate: `${year}-12-31`,
        };
      } else {
        const month = parseInt(filterMonth);
        const lastDay = new Date(year, month, 0).getDate();
        return {
          filterStartDate: `${year}-${String(month).padStart(2, "0")}-01`,
          filterEndDate: `${year}-${String(month).padStart(2, "0")}-${lastDay}`,
        };
      }
    }
  }, [filterYear, filterPeriodType, filterMonth, filterQuarter]);

  // --------------------------------------------------------------------------
  // Effects
  // --------------------------------------------------------------------------

  useEffect(() => {
    setFilterMonth("all");
  }, [filterYear]);

  // Sync available months from server after mount
  useEffect(() => {
    getAvailableMonthsPresupuestos().then((result) => {
      if (result.success) setAvailableMonths(result.data);
    });
  }, []);

  // --------------------------------------------------------------------------
  // Data loading (filter-driven)
  // --------------------------------------------------------------------------

  const loadPresupuestos = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const hasFilters =
        filterStartDate ||
        filterEndDate ||
        (filterEstado && filterEstado !== "all") ||
        (filterCliente && filterCliente !== "all");

      const result = hasFilters
        ? await getPresupuestosByFilters(
            filterStartDate || undefined,
            filterEndDate || undefined,
            filterEstado && filterEstado !== "all"
              ? (filterEstado as EstadoPresupuesto)
              : undefined,
            filterCliente && filterCliente !== "all"
              ? filterCliente
              : undefined,
          )
        : await getPresupuestos();

      if (result.success) {
        setPresupuestos(result.data);
      } else {
        setError(result.error);
      }
    } finally {
      setIsLoading(false);
    }
  }, [filterStartDate, filterEndDate, filterEstado, filterCliente]);

  useEffect(() => {
    if (!didSkipInitialFetch.current) {
      didSkipInitialFetch.current = true;
      return;
    }
    loadPresupuestos();
  }, [loadPresupuestos]);

  // --------------------------------------------------------------------------
  // Handlers
  // --------------------------------------------------------------------------

  const handleNewPresupuesto = () => router.push("/presupuestos/nueva");

  const handleViewPresupuesto = (id: string) =>
    router.push(`/presupuestos/${id}`);

  const handleDownloadPDF = async (presupuestoId: string) => {
    setLoadingAction(presupuestoId);
    try {
      const result = await getPresupuestoCompleto(presupuestoId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      const presupuesto = result.data;
      const blob = await createPresupuestoPdf(presupuesto);
      downloadFile(blob, `Presupuesto-${presupuesto.numero}.pdf`);
    } catch (err) {
      console.error("Error generating PDF:", err);
      toast.error("Error al generar el PDF");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSendEmail = async (presupuestoId: string, numero: string) => {
    // Before any await, so the browser does not block the tab
    const gmailTab = openGmailTab(`el presupuesto ${numero}`);
    setLoadingAction(presupuestoId);
    try {
      const result = await getPresupuestoCompleto(presupuestoId);
      if (!result.success) {
        gmailTab?.close();
        toast.error(result.error);
        return;
      }
      const presupuesto = result.data;
      const blob = await createPresupuestoPdf(presupuesto);
      await openInGmail(gmailTab, {
        pdf: blob,
        filename: `Presupuesto-${presupuesto.numero}.pdf`,
        to: presupuesto.cliente.email,
        subject: `Presupuesto ${presupuesto.numero} - ${DATOS_EMPRESA.nombre}`,
        body:
          `Estimado/a ${presupuesto.cliente.nombre},\n\n` +
          `Adjunto le enviamos el presupuesto ${presupuesto.numero} para los servicios solicitados.\n\n` +
          `Importe total: ${formatCurrency(presupuesto.total)}\n\n` +
          `Este presupuesto tiene validez hasta el ${formatDate(presupuesto.fecha_validez)}.\n\n` +
          `Quedamos a su disposición para cualquier consulta.\n\n` +
          `Atentamente,\n${DATOS_EMPRESA.nombre}`,
      });
    } catch (err) {
      console.error("Error sending email:", err);
      gmailTab?.close();
      toast.error("Error al preparar el correo");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleConvertToFactura = async (presupuestoId: string) => {
    const accepted = await confirm({
      title: "¿Convertir a factura?",
      description:
        "Se creará una factura en borrador y el presupuesto quedará aceptado, sin poder editarse.",
      actionLabel: "Convertir",
    });
    if (!accepted) return;
    setLoadingAction(presupuestoId);
    try {
      const result = await convertPresupuestoToFactura(presupuestoId);
      if (result.success) {
        toast.success("Presupuesto convertido a factura");
        router.push(`/facturas/${result.data.id}`);
      } else {
        toast.error(result.error);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDuplicate = async (presupuestoId: string) => {
    setLoadingAction(presupuestoId);
    try {
      const result = await duplicatePresupuesto(presupuestoId);
      if (result.success) {
        loadPresupuestos();
        toast.success("Presupuesto duplicado");
        router.push(`/presupuestos/${result.data.id}`);
      } else {
        toast.error(result.error);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleMarkAsRechazado = async (presupuestoId: string) => {
    setLoadingAction(presupuestoId);
    try {
      const result = await updateEstadoPresupuesto(presupuestoId, "rechazado");
      if (result.success) {
        loadPresupuestos();
        toast.success("Presupuesto marcado como rechazado");
      } else {
        toast.error(result.error);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleMarkAsExpirado = async (presupuestoId: string) => {
    setLoadingAction(presupuestoId);
    try {
      const result = await updateEstadoPresupuesto(presupuestoId, "expirado");
      if (result.success) {
        loadPresupuestos();
        toast.success("Presupuesto marcado como expirado");
      } else {
        toast.error(result.error);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDeletePresupuesto = async (presupuestoId: string) => {
    const accepted = await confirm({
      title: "¿Eliminar presupuesto?",
      description: "Esta acción no se puede deshacer.",
      actionLabel: "Eliminar",
      destructive: true,
    });
    if (!accepted) return;
    setLoadingAction(presupuestoId);
    try {
      const result = await deletePresupuesto(presupuestoId);
      if (result.success) {
        loadPresupuestos();
        toast.success("Presupuesto eliminado");
      } else {
        toast.error(result.error);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleClearFilters = () => {
    setFilterYear("all");
    setFilterPeriodType("month");
    setFilterMonth("all");
    setFilterQuarter("1");
    setFilterEstado("");
    setFilterCliente("");
  };

  const hasActiveFilters =
    (filterYear && filterYear !== "all") ||
    (filterEstado && filterEstado !== "all") ||
    (filterCliente && filterCliente !== "all");

  // --------------------------------------------------------------------------
  // Render
  // --------------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Presupuestos</h1>
          <p className="text-neutral-600">Gestiona tus presupuestos</p>
        </div>
        <Button onClick={handleNewPresupuesto}>
          <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
          Nuevo Presupuesto
        </Button>
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-neutral-200 bg-white p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-neutral-500" aria-hidden="true" />
            <span className="font-medium text-neutral-700">Filtros</span>
          </div>
          {hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={handleClearFilters}>
              <X className="h-4 w-4 mr-2" aria-hidden="true" />
              Limpiar filtros
            </Button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {filterPeriodType === "month" &&
            filterYear &&
            filterYear !== "all" && (
              <div className="space-y-2">
                <Label htmlFor="filter-month">Mes</Label>
                <Select value={filterMonth} onValueChange={setFilterMonth}>
                  <SelectTrigger id="filter-month">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {monthsForYear.length > 0
                      ? monthsForYear.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))
                      : Array.from({ length: 12 }, (_, i) => {
                          const date = new Date(parseInt(filterYear), i);
                          const monthName = new Intl.DateTimeFormat("es-ES", {
                            month: "long",
                          }).format(date);
                          return (
                            <SelectItem key={i + 1} value={(i + 1).toString()}>
                              {monthName.charAt(0).toUpperCase() +
                                monthName.slice(1)}
                            </SelectItem>
                          );
                        })}
                  </SelectContent>
                </Select>
              </div>
            )}
          {filterPeriodType === "quarter" &&
            filterYear &&
            filterYear !== "all" && (
              <div className="space-y-2">
                <Label htmlFor="filter-quarter">Trimestre</Label>
                <Select value={filterQuarter} onValueChange={setFilterQuarter}>
                  <SelectTrigger id="filter-quarter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Q1 (Ene-Mar)</SelectItem>
                    <SelectItem value="2">Q2 (Abr-Jun)</SelectItem>
                    <SelectItem value="3">Q3 (Jul-Sep)</SelectItem>
                    <SelectItem value="4">Q4 (Oct-Dic)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          <div className="space-y-2">
            <Label htmlFor="filter-period">Periodo</Label>
            <Select
              value={filterPeriodType}
              onValueChange={(value) =>
                setFilterPeriodType(value as "month" | "quarter" | "year")
              }
              disabled={!filterYear || filterYear === "all"}
            >
              <SelectTrigger id="filter-period">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="month">Mes</SelectItem>
                <SelectItem value="quarter">Trimestre</SelectItem>
                <SelectItem value="year">Año</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-year">Año</Label>
            <Select value={filterYear} onValueChange={setFilterYear}>
              <SelectTrigger id="filter-year">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {availableYears.map((year) => (
                  <SelectItem key={year} value={year}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-estado">Estado</Label>
            <Select value={filterEstado} onValueChange={setFilterEstado}>
              <SelectTrigger id="filter-estado">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pendiente">Pendiente</SelectItem>
                <SelectItem value="aceptado">Aceptado</SelectItem>
                <SelectItem value="rechazado">Rechazado</SelectItem>
                <SelectItem value="expirado">Expirado</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-cliente">Cliente</Label>
            <Select value={filterCliente} onValueChange={setFilterCliente}>
              <SelectTrigger id="filter-cliente">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {clientes.map((cliente) => (
                  <SelectItem key={cliente.id} value={cliente.id}>
                    {cliente.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <ErrorMessage>{error}</ErrorMessage>
      )}

      {/* Table */}
      <div className="rounded-lg border border-neutral-200 bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-neutral-500">Cargando...</div>
        ) : presupuestos.length === 0 ? (
          <div className="p-8 text-center text-neutral-500">
            {error
              ? "No se han podido cargar los datos"
              : hasActiveFilters
              ? "No hay presupuestos que coincidan con los filtros"
              : "No hay presupuestos registrados"}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-medium text-neutral-600">
                    Número
                  </th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-neutral-600">
                    Cliente
                  </th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-neutral-600">
                    Fecha
                  </th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-neutral-600">
                    Validez
                  </th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-neutral-600">
                    Total
                  </th>
                  <th className="text-center px-4 py-3 text-sm font-medium text-neutral-600">
                    Estado
                  </th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-neutral-600">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {presupuestos.map((presupuesto) => {
                  const isExpired = isPresupuestoExpired(
                    presupuesto.fecha_validez,
                  );
                  return (
                    <tr
                      key={presupuesto.id}
                      onClick={() => handleViewPresupuesto(presupuesto.id)}
                      className="hover:bg-neutral-50 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-neutral-900">
                        <Link
                          href={`/presupuestos/${presupuesto.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:underline"
                        >
                          {presupuesto.numero}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-900">
                        {presupuesto.cliente.nombre}
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-600">
                        {formatDate(presupuesto.fecha)}
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-600">
                        <div className="flex items-center gap-2">
                          {formatDate(presupuesto.fecha_validez)}
                          {isExpired && presupuesto.estado === "pendiente" && (
                            <span title="Expirado">
                              <span className="sr-only">Expirado</span>
                              <AlertTriangle
                                className="h-4 w-4 text-amber-500"
                                aria-hidden="true"
                              />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-900 text-right font-medium">
                        {formatCurrency(presupuesto.total)}
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${estadoPresupuestoBadgeStyles[presupuesto.estado]}`}
                          style={{
                            backgroundColor:
                              estadoPresupuestoBadgeColors[presupuesto.estado],
                          }}
                        >
                          {presupuesto.estado === "pendiente" && (
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {presupuesto.estado === "aceptado" && (
                            <CircleCheck
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          {presupuesto.estado === "rechazado" && (
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {presupuesto.estado === "expirado" && (
                            <CalendarX
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          {estadoPresupuestoLabels[presupuesto.estado]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              disabled={loadingAction === presupuesto.id}
                              onClick={(e) => e.stopPropagation()}
                              aria-label="Abrir menú de acciones"
                            >
                              {loadingAction === presupuesto.id ? (
                                <Loader2
                                  className="h-4 w-4 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <MoreHorizontal
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              )}
                            </Button>
                          </DropdownMenuTrigger>
                          {/* React bubbles menu clicks to the row, which opens the detail */}
                          <DropdownMenuContent
                            align="end"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <DropdownMenuItem
                              onClick={() =>
                                handleViewPresupuesto(presupuesto.id)
                              }
                            >
                              <Eye
                                className="h-4 w-4 mr-2"
                                aria-hidden="true"
                              />
                              Ver / Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDownloadPDF(presupuesto.id)}
                            >
                              <Download
                                className="h-4 w-4 mr-2"
                                aria-hidden="true"
                              />
                              Descargar PDF
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleSendEmail(
                                  presupuesto.id,
                                  presupuesto.numero,
                                )
                              }
                            >
                              <Mail
                                className="h-4 w-4 mr-2"
                                aria-hidden="true"
                              />
                              Enviar por Gmail
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {presupuesto.estado !== "rechazado" &&
                              !presupuesto.factura_id && (
                              <DropdownMenuItem
                                onClick={() =>
                                  handleConvertToFactura(presupuesto.id)
                                }
                              >
                                <FileText
                                  className="h-4 w-4 mr-2"
                                  aria-hidden="true"
                                />
                                Convertir a Factura
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => handleDuplicate(presupuesto.id)}
                            >
                              <Copy
                                className="h-4 w-4 mr-2"
                                aria-hidden="true"
                              />
                              Duplicar
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {presupuesto.estado === "pendiente" && (
                              <>
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleMarkAsRechazado(presupuesto.id)
                                  }
                                >
                                  <XCircle
                                    className="h-4 w-4 mr-2"
                                    aria-hidden="true"
                                  />
                                  Marcar como rechazado
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleMarkAsExpirado(presupuesto.id)
                                  }
                                >
                                  <XCircle
                                    className="h-4 w-4 mr-2"
                                    aria-hidden="true"
                                  />
                                  Marcar como expirado
                                </DropdownMenuItem>
                              </>
                            )}
                            {presupuesto.estado !== "aceptado" && (
                              <DropdownMenuItem
                                onClick={() =>
                                  handleDeletePresupuesto(presupuesto.id)
                                }
                                className="text-red-600 focus:text-red-600"
                              >
                                <Trash2
                                  className="h-4 w-4 mr-2"
                                  aria-hidden="true"
                                />
                                Eliminar
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {confirmDialog}
    </div>
  );
}
