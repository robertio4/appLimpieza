interface EmailWithPdf {
  to: string;
  subject: string;
  body: string;
  filename: string;
  pdf: Buffer;
}

/** Base64 in lines of 76 characters, as required by RFC 2045 */
function base64Lines(data: Buffer): string {
  return data.toString("base64").replace(/.{76}(?=.)/g, "$&\r\n");
}

/** Encodes header text (RFC 2047), split so no encoded word is over 75 chars */
function encodeHeader(text: string): string {
  const chunks: string[] = [];
  let chunk = "";
  for (const char of Array.from(text)) {
    if (Buffer.byteLength(chunk + char) > 45) {
      chunks.push(chunk);
      chunk = "";
    }
    chunk += char;
  }
  chunks.push(chunk);
  return chunks
    .map((c) => `=?UTF-8?B?${Buffer.from(c).toString("base64")}?=`)
    .join("\r\n ");
}

/** Builds a MIME message with a plain text body and a PDF attachment */
export function buildEmailWithPdf(email: EmailWithPdf): Buffer {
  const boundary = `pdf_${crypto.randomUUID()}`;
  // Line breaks would allow injecting extra headers
  const to = email.to.replace(/[\r\n]+/g, " ").trim();
  const filename = email.filename.replace(/[^\w.-]/g, "_");

  return Buffer.from(
    [
      ...(to ? [`To: ${to}`] : []),
      `Subject: ${encodeHeader(email.subject)}`,
      "MIME-Version: 1.0",
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      "",
      `--${boundary}`,
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      base64Lines(Buffer.from(email.body)),
      `--${boundary}`,
      `Content-Type: application/pdf; name="${filename}"`,
      `Content-Disposition: attachment; filename="${filename}"`,
      "Content-Transfer-Encoding: base64",
      "",
      base64Lines(email.pdf),
      `--${boundary}--`,
      "",
    ].join("\r\n"),
  );
}
