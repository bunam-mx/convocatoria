import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import nodemailer from "nodemailer";
import { google } from "googleapis";
const app = express();
const port = Number(process.env.PORT || 3000);
const origins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((x) => x.trim())
  .filter(Boolean);
app.use(helmet());
app.use(cors({ origin: origins.length ? origins : false }));
app.use(express.json({ limit: "10kb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 50 }));
const mailer = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === "true",
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
});
function sheets() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}
app.get("/convocatoria/health", (_req, res) => res.json({ ok: true }));

app.post("/convocatoria/api/preregistration", async (req, res) => {
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res
      .status(400)
      .json({ message: "Proporciona una dirección de correo válida." });
  try {
    await sheets().spreadsheets.values.append({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: process.env.GOOGLE_SHEET_RANGE || "Prerregistro!A:C",
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [[new Date().toISOString(), email, "pendiente"]] },
    });
    await mailer.sendMail({
      from: process.env.MAIL_FROM,
      to: email,
      subject: "Prerregistro Bachillerato a distancia UNAM",
      text: "Gracias por tu interés en el Bachillerato a distancia de la UNAM.\n\nTe recomendamos tener lista la documentación que vas a necesitar para completar tu registro:\n∘ Certificado de secundaria (promedio mínimo de 7)\n∘ Acta de nacimiento\n∘ CURP (en caso de nacionalidad mexicana)\n∘ Identificación oficial (ej: INE, pasaporte, matrícula consular)\n∘ Comprobante de domicilio en el extranjero (ej: pago de algún servicio: luz, teléfono, tarjeta bancaria)\n∘Una fotografía a color (tamaño infantil o pasaporte)\n\nCualquier duda, puedes contactarnos a través del correo electrónico: dulce_sanchez@cuaed.unam.mx\n\nLa Mtra. Dulce Sánchez se pondrá en contacto por este medio en los próximos días para dar seguimiento a tu prerregistro.\n\n\nEste mensaje confirma únicamente tu prerregistro; no sustituye el registro oficial.",
    });
    res
      .status(201)
      .json({
        message: "Tu correo fue registrado. Revisa tu bandeja de entrada.",
      });
  } catch (error) {
    console.error("preregistration error", error);
    res
      .status(500)
      .json({
        message:
          "No fue posible procesar tu solicitud. Intenta nuevamente más tarde.",
      });
  }
});
app.listen(port, () =>
  console.log("Preregistration API listening on port " + port),
);
