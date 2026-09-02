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
const registrationHelpUrl =
  process.env.REGISTRATION_HELP_URL ||
  "https://www.bunam.unam.mx/convocatoria/registro";
const registrationSheetRange =
  process.env.REGISTRATION_SHEET_RANGE || "RegistroDatos!A:G";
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
    const registrationUrl = new URL(registrationHelpUrl);
    registrationUrl.searchParams.set("email", email);
    const registrationLink = registrationUrl.toString();
    const registrationHtmlLink = registrationLink
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;");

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
      text: `Gracias por tu interés en el Bachillerato a distancia de la UNAM.

Recuerda que este bachillerato es únicamente para personas hispanohablantes que viven fuera de la República Mexicana.

Te recomendamos tener lista la documentación que vas a necesitar para completar tu registro:
∘ Certificado de secundaria (promedio mínimo de 7)
∘ Acta de nacimiento
∘ CURP (en caso de nacionalidad mexicana)
∘ Identificación oficial (ej: INE, pasaporte, matrícula consular)
∘ Comprobante de domicilio en el extranjero (ej: pago de algún servicio: luz, teléfono, tarjeta bancaria)
∘ Una fotografía a color (tamaño infantil o pasaporte)

Es importante que estés al pendiente de la página del B@UNAM: bunam.unam.mx, debido a que ahí se publicará la convocatoria.

Cualquier duda, también puedes contactar a la Mtra. Dulce Sánchez a través del correo electrónico: dulce_sanchez@cuaed.unam.mx

Para ayudarte con tu registro puedes ir al sitio web: ${registrationLink}

Este mensaje confirma únicamente tu prerregistro; no sustituye el registro oficial.`,
      html: `<p>Gracias por tu interés en el Bachillerato a distancia de la UNAM.</p>
<p>Recuerda que este bachillerato es únicamente para personas hispanohablantes que viven fuera de la República Mexicana.</p>
<p>Te recomendamos tener lista la documentación que vas a necesitar para completar tu registro:</p>
<ul>
  <li>Certificado de secundaria (promedio mínimo de 7)</li>
  <li>Acta de nacimiento</li>
  <li>CURP (en caso de nacionalidad mexicana)</li>
  <li>Identificación oficial (ej: INE, pasaporte, matrícula consular)</li>
  <li>Comprobante de domicilio en el extranjero (ej: pago de algún servicio: luz, teléfono, tarjeta bancaria)</li>
  <li>Una fotografía a color (tamaño infantil o pasaporte)</li>
</ul>
<p>Es importante que estés al pendiente de la página del B@UNAM: <a href="https://bunam.unam.mx">bunam.unam.mx</a>, debido a que ahí se publicará la convocatoria.</p>
<p>Cualquier duda, también puedes contactar a la Mtra. Dulce Sánchez a través del correo electrónico: <a href="mailto:dulce_sanchez@cuaed.unam.mx">dulce_sanchez@cuaed.unam.mx</a></p>
<p style="margin: 24px 0;">
  <a href="${registrationHtmlLink}" style="display: inline-block; padding: 12px 20px; background-color: #0056a6; color: #ffffff; text-decoration: none; border-radius: 4px; font-weight: bold;">Para ayudarte con tu registro da clic aquí</a>
</p>
<p>Este mensaje confirma únicamente tu prerregistro; no sustituye el registro oficial.</p>`,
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

app.post("/convocatoria/api/registration", async (req, res) => {
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const phone =
    typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
  const age = typeof req.body?.age === "string" ? req.body.age.trim() : "";
  const country =
    typeof req.body?.country === "string" ? req.body.country.trim() : "";
  const referral =
    typeof req.body?.referral === "string" ? req.body.referral.trim() : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res
      .status(400)
      .json({ message: "El enlace no contiene una dirección de correo válida." });
  if (!name || !phone || !age || !country || !referral)
    return res.status(400).json({ message: "Completa todos los campos." });
  if (!/^\d{1,3}$/.test(age) || Number(age) < 1 || Number(age) > 120)
    return res.status(400).json({ message: "Proporciona una edad válida." });

  try {
    await sheets().spreadsheets.values.append({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: registrationSheetRange,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[new Date().toISOString(), email, name, phone, age, country, referral]],
      },
    });
    res.status(201).json({ message: "Tu registro fue guardado correctamente." });
  } catch (error) {
    console.error("registration error", error);
    res.status(500).json({
      message: "No fue posible guardar tu registro. Intenta nuevamente más tarde.",
    });
  }
});

app.listen(port, () =>
  console.log("Preregistration API listening on port " + port),
);
