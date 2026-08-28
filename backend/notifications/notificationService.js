const { run, get } = require('../db');

class NotificationService {
  /**
   * Triggers a notification for a client regarding a property match
   * @param {number} clientId - Monitored property client ID
   * @param {number} propertyMatchId - Matches table primary key
   * @param {string} riskLevel - HIGH, MEDIUM, or LOW
   * @param {string} surveyNumber - The survey number matched
   * @param {string} village - The village location matched
   */
  async notifyClient(clientId, propertyMatchId, riskLevel, surveyNumber, village) {
    try {
      // 1. Fetch client contact details
      const client = await get('SELECT name, email, subscription_tier FROM clients WHERE id = ?', [clientId]);
      if (!client) {
        throw new Error(`Client ID ${clientId} not found.`);
      }

      const title = `⚠️ DISPUTE ALERT: ${riskLevel} Risk Land Dispute Detected`;
      const message = `Dear ${client.name}, a property dispute notice has been detected matching your monitored property (Survey No. ${surveyNumber}, Village ${village}). The computed risk level is ${riskLevel}. Please log in to your dashboard to review the court/authority notice details immediately.`;
      
      const timestamp = new Date().toISOString();

      // 2. Save Notification to Database
      const result = await run(`
        INSERT INTO notifications (client_id, property_match_id, title, message, is_read, created_at)
        VALUES (?, ?, ?, ?, 0, ?)
      `, [clientId, propertyMatchId, title, message, timestamp]);

      console.log(`[NotificationService] Database alert registered for Client ID ${clientId} (Notification ID: ${result.id})`);

      // 3. Dispatch Channel Deliveries (Mocks)
      console.log(`\n=================== OUTBOUND ALERT DISPATCH ===================`);
      console.log(`To: ${client.name} <${client.email}>`);
      console.log(`Subject: ${title}`);
      console.log(`Message: ${message}`);
      console.log(`Channel (Dashboard): ACTIVE (Logged in App)`);

      // Enforce subscription-based routing logic
      if (client.subscription_tier === 'PROFESSIONAL' || client.subscription_tier === 'ENTERPRISE') {
        console.log(`Channel (Email Delivery): MOCK SENT successfully via SMTP.`);
      } else {
        console.log(`Channel (Email Delivery): SKIPPED (Upgrade subscription from BASIC for email alerts).`);
      }

      if (client.subscription_tier === 'ENTERPRISE') {
        console.log(`Channel (SMS Alert): MOCK SMS DISPATCHED to configured mobile endpoint.`);
        console.log(`Channel (WhatsApp Webhook): MOCK WHATSAPP DISPATCHED to client profile.`);
      } else {
        console.log(`Channel (SMS/WhatsApp): SKIPPED (Requires ENTERPRISE subscription tier).`);
      }
      console.log(`================================================================\n`);

      // Audit logs log
      await run(`
        INSERT INTO audit_logs (action, details, timestamp)
        VALUES (?, ?, ?)
      `, ['NOTIFICATION_DISPATCH', `Notification ID ${result.id} dispatched to ${client.name} via tier ${client.subscription_tier}`, timestamp]);

      return result.id;
    } catch (error) {
      console.error('[NotificationService] Dispatch error:', error);
      throw error;
    }
  }
}

module.exports = new NotificationService();
