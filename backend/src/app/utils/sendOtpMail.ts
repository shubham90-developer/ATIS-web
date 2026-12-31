import nodemailer from "nodemailer";

export const sendOtpMail = async (
  to: string,
  code: string,
  purpose: "login" | "reset",
): Promise<boolean> => {
  const action = purpose === "login" ? "sign in" : "reset your password";

  try {
    // created here (not at import time) so that .env is already loaded
    const port = Number(process.env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });

    await transporter.sendMail({
      from: `"ATIS" <${process.env.SMTP_USER}>`,
      to,
      subject:
        purpose === "login"
          ? "ATIS - Your sign-in code"
          : "ATIS - Your password reset code",
      text: `Your ATIS code to ${action} is ${code}. It expires in 5 minutes. If you did not request it, ignore this email.`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #eee;border-radius:8px">
          <h2 style="margin:0 0 16px">ATIS</h2>
          <p>Use this code to ${action}:</p>
          <p style="font-size:32px;font-weight:bold;letter-spacing:8px">${code}</p>
          <p style="color:#666">It expires in 5 minutes. If you did not request it, ignore this email.</p>
        </div>`,
    });
    return true;
  } catch (error) {
    console.error("OTP mail failed:", error);
    return false;
  }
};
