/**
 * Notification Service for MobiTrace
 * Handles sending mock multi-channel alerts (SMS, Email)
 */

const colors = {
  reset: "\x1b[0m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  bold: "\x1b[1m",
  bgBlack: "\x1b[40m"
};

export class NotificationService {
  /**
   * Mock sending SMS alert
   */
  static async sendSMS(toPhone: string, message: string): Promise<boolean> {
    console.log(`\n${colors.bgBlack}${colors.yellow}${colors.bold}--- [MOCK SMS DISPATCHER] ---`);
    console.log(`TO:      ${toPhone}`);
    console.log(`MESSAGE: ${message}`);
    console.log(`STATUS:  Sent successfully via Twilio Gateway`);
    console.log(`-----------------------------------------${colors.reset}\n`);
    return true;
  }

  /**
   * Mock sending Email alert
   */
  static async sendEmail(toEmail: string, subject: string, htmlContent: string): Promise<boolean> {
    console.log(`\n${colors.bgBlack}${colors.cyan}${colors.bold}--- [MOCK EMAIL DISPATCHER] ---`);
    console.log(`TO:      ${toEmail}`);
    console.log(`SUBJECT: ${subject}`);
    console.log(`BODY:    ${htmlContent.replace(/<[^>]*>/g, " ")}`); // Strips HTML for console output
    console.log(`STATUS:  Sent successfully via SendGrid Gateway`);
    console.log(`-------------------------------------------${colors.reset}\n`);
    return true;
  }

  /**
   * Alert the owner when their stolen phone is queried on the platform
   */
  static async alertOwnerOnSearch(
    ownerName: string,
    ownerPhone: string,
    ownerEmail: string,
    deviceModel: string,
    searchLocation: string,
    ipAddress: string
  ) {
    const smsMessage = `[MobiTrace Alert] Hello ${ownerName}, your stolen ${deviceModel} was searched in area: ${searchLocation} (IP: ${ipAddress}). Report shared with local authorities.`;
    const emailSubject = `⚠️ SECURITY ALERT: Your Stolen ${deviceModel} Was Searched`;
    const emailBody = `
      <h3>Dear ${ownerName},</h3>
      <p>We detected search activity on our national IMEI database for your reported stolen device: <strong>${deviceModel}</strong>.</p>
      <ul>
        <li><strong>Location:</strong> ${searchLocation}</li>
        <li><strong>Searcher IP Address:</strong> ${ipAddress}</li>
        <li><strong>Timestamp:</strong> ${new Date().toLocaleString()}</li>
      </ul>
      <p>This information has been updated in your case report logs for police review.</p>
      <p>Sincerely,<br/>MobiTrace Security Team</p>
    `;

    // Dispatch concurrently
    await Promise.all([
      this.sendSMS(ownerPhone, smsMessage),
      this.sendEmail(ownerEmail, emailSubject, emailBody)
    ]);
  }
}
