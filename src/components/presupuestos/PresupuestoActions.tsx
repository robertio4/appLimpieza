"use client";

import { useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PresupuestoPDF } from "./PresupuestoPDF";
import { openGmailTab, showGmailDraft } from "@/lib/gmail";
import { formatCurrency } from "@/lib/utils";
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
      const blob = await pdf(
        <PresupuestoPDF presupuesto={presupuesto} />
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Presupuesto-${presupuesto.numero}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return true;
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Error al generar el PDF");
      return false;
    } finally {
      setIsDownloading(false);
    }
  };

  const sendByGmail = async () => {
    // Before any await, so the browser does not block the tab
    const gmailTab = openGmailTab();
    setIsSending(true);
    try {
      // First download the PDF
      const downloaded = await downloadPDF();
      if (!downloaded) {
        gmailTab?.close();
        return;
      }

      // Prepare email content
      showGmailDraft(gmailTab, {
        to: presupuesto.cliente.email,
        subject: `Presupuesto ${presupuesto.numero} - ${DATOS_EMPRESA.nombre}`,
        body:
          `Estimado/a ${presupuesto.cliente.nombre},\n\n` +
          `Adjunto le enviamos el presupuesto ${presupuesto.numero} para los servicios solicitados.\n\n` +
          `Importe total: ${formatCurrency(presupuesto.total)}\n\n` +
          `Este presupuesto tiene validez hasta el ${new Date(presupuesto.fecha_validez).toLocaleDateString("es-ES")}.\n\n` +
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
    <div className="flex gap-2">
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
