"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createPresupuestoPdf } from "@/lib/documento-pdf";
import { downloadFile } from "@/lib/download";
import { openGmailTab, openInGmail } from "@/lib/gmail";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { PresupuestoCompleto } from "@/types/database";
import { DATOS_EMPRESA } from "@/lib/constants";
import { Download, Mail, Loader2 } from "lucide-react";

interface PresupuestoActionsProps {
  presupuesto: PresupuestoCompleto;
}

export function PresupuestoActions({ presupuesto }: PresupuestoActionsProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const downloadPDF = async () => {
    setIsDownloading(true);
    try {
      const blob = await createPresupuestoPdf(presupuesto);
      downloadFile(blob, `Presupuesto-${presupuesto.numero}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Error al generar el PDF");
    } finally {
      setIsDownloading(false);
    }
  };

  const sendByGmail = async () => {
    // Before any await, so the browser does not block the tab
    const gmailTab = openGmailTab(`el presupuesto ${presupuesto.numero}`);
    setIsSending(true);
    try {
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
    } catch (error) {
      console.error("Error sending email:", error);
      gmailTab?.close();
      toast.error("Error al preparar el correo");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={downloadPDF}
        disabled={isDownloading || isSending}
      >
        {isDownloading ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Download className="h-4 w-4 mr-2" />
        )}
        Descargar PDF
      </Button>
      <Button onClick={sendByGmail} disabled={isDownloading || isSending}>
        {isSending ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Mail className="h-4 w-4 mr-2" />
        )}
        Enviar por Gmail
      </Button>
    </div>
  );
}
