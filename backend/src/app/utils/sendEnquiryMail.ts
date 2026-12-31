import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: Number(process.env.SMTP_PORT || 465) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// user input goes into HTML, so escape it
const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

export const sendEnquiryMail = async (
  subject: string,
  fields: Record<string, unknown>,
  replyTo?: string,
) => {
  const rows = Object.entries(fields)
    .map(
      ([label, value]) =>
        `<tr><td><b>${escapeHtml(label)}</b></td><td>${escapeHtml(value || "-")}</td></tr>`,
    )
    .join("");

  try {
    await transporter.sendMail({
      from: `"Website Enquiry" <${process.env.SMTP_USER}>`,
      to: process.env.NOTIFY_EMAIL,
      replyTo,
      subject,
      html: `<h3>${escapeHtml(subject)}</h3><table cellpadding="6" border="1" style="border-collapse:collapse">${rows}</table>`,
    });
  } catch (error) {
    // the enquiry is already saved, so a mail failure must not fail the request
    console.error("Enquiry mail failed:", error);
  }
};
