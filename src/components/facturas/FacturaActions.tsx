"use client";

import { useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FacturaPDF } from "./FacturaPDF";
import { openGmailTab, showGmailDraft } from "@/lib/gmail";
import { formatCurrency } from "@/lib/utils";
import type { FacturaCompleta } from "@/types/database";
import { DATOS_EMPRESA } from "@/lib/constants";
import { Download, Mail, Loader2 } from "lucide-react";

interface FacturaActionsProps {
  factura: FacturaCompleta;
}

export function FacturaActions({ factura }: FacturaActionsProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const downloadPDF = async () => {
    setIsDownloading(true);
    try {
      const blob = await pdf(<FacturaPDF factura={factura} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Factura-${factura.numero}.pdf`;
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
        to: factura.cliente.email,
        subject: `Factura ${factura.numero} - ${DATOS_EMPRESA.nombre}`,
        body:
          `Estimado/a ${factura.cliente.nombre},\n\n` +
          `Adjunto le enviamos la factura ${factura.numero} correspondiente a nuestros servicios.\n\n` +
          `Importe total: ${formatCurrency(factura.total)}\n\n` +
          /*           `Por favor, realice el pago mediante transferencia a:\n` +
          `${DATOS_EMPRESA.iban}\n\n` + */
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
