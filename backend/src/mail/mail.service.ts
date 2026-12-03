import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';

/**
 * Sends the sign-up and reset codes. With RESEND_API_KEY set it sends through
 * Resend; without it (development and tests) it keeps the last code per
 * address in memory and logs a line, so no email leaves the machine.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly outbox = new Map<string, string>();

  private get from(): string {
    return process.env.MAIL_FROM || 'Echo <support@mail.tezerayo.com>';
  }

  async sendCode(to: string, code: string, purpose: 'SIGNUP' | 'RESET') {
    const subject =
      purpose === 'SIGNUP' ? 'Your Echo verification code' : 'Your Echo password reset code';
    const lead =
      purpose === 'SIGNUP'
        ? 'Use this code to finish creating your Echo account.'
        : 'Use this code to reset your Echo password.';
    const text = `${lead}\n\nYour code is ${code}. It expires in 10 minutes.\n\nIf you did not ask for this, you can ignore this email.`;
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      this.outbox.set(to, code);
      // Local runs can opt in to seeing the code, so sign-up and reset can be tried by hand or by UI flows.
      const show = process.env.MAIL_LOG_CODES === 'true' && process.env.NODE_ENV !== 'production';
      this.logger.log(`(no RESEND_API_KEY) ${purpose} code for ${to} ${show ? `is ${code}` : 'kept in memory'}`);
      return;
    }
    const html = `<p>${lead}</p><p style="font-size:28px;letter-spacing:6px"><b>${code}</b></p><p>It expires in 10 minutes. If you did not ask for this, you can ignore this email.</p>`;
    let response: Response;
    try {
      response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from: this.from, to: [to], subject, text, html }),
      });
    } catch {
      throw new ServiceUnavailableException("We couldn't send the code. Try again.");
    }
    if (!response.ok) {
      this.logger.error(`Resend returned ${response.status}`);
      throw new ServiceUnavailableException("We couldn't send the code. Try again.");
    }
  }

  /** Development and test helper: the last code kept for an address. */
  peek(to: string): string | undefined {
    return this.outbox.get(to);
  }
}
