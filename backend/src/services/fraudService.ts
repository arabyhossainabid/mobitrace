import prisma from "../utils/prisma.js";

const colors = {
  reset: "\x1b[0m",
  red: "\x1b[31m",
  magenta: "\x1b[35m",
  bold: "\x1b[1m",
  bgBlack: "\x1b[40m"
};

export interface FraudAlert {
  type: "DUPLICATE_IMEI_REGISTRATION" | "BRUTE_FORCE_LOOKUP" | "VELOCITY_TRANSFERS";
  severity: "medium" | "high" | "critical";
  description: string;
  timestamp: Date;
  meta: any;
}

export class FraudService {
  /**
   * Scans log databases and registers potential fraud activities
   */
  static async scanForFraud(): Promise<FraudAlert[]> {
    const alerts: FraudAlert[] = [];

    // 1. Detect multiple searches from the same IP targeting different IMEIs (brute force registry scanning)
    const rawSearchLogs = await prisma.searchLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100
    });

    const ipSearchCount: Record<string, Set<string>> = {};
    rawSearchLogs.forEach((log: any) => {
      if (!ipSearchCount[log.searcherIp]) {
        ipSearchCount[log.searcherIp] = new Set();
      }
      ipSearchCount[log.searcherIp].add(log.searchedImei);
    });

    for (const [ip, uniqueImeis] of Object.entries(ipSearchCount)) {
      if (uniqueImeis.size > 5) {
        alerts.push({
          type: "BRUTE_FORCE_LOOKUP",
          severity: "high",
          description: `IP address ${ip} searched for ${uniqueImeis.size} unique IMEIs in a short timeframe. Possible automated script scanning.`,
          timestamp: new Date(),
          meta: { ip, uniqueImeisCount: uniqueImeis.size }
        });
      }
    }

    // 2. Scan for duplicate IMEI claims in the database (duplicate status)
    // We already check this at register level to prevent DB duplicates, but we could scan logs
    // for multiple registration attempts of the same IMEI.

    if (alerts.length > 0) {
      console.log(`\n${colors.bgBlack}${colors.red}${colors.bold}--- [AI FRAUD ENGINE DETECTED ALERTS] ---`);
      alerts.forEach(alert => {
        console.log(`[${alert.severity.toUpperCase()}] ${alert.type}: ${alert.description}`);
      });
      console.log(`-----------------------------------------${colors.reset}\n`);
    }

    return alerts;
  }
}
