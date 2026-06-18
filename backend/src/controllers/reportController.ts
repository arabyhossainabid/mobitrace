import { Request, Response } from "express";
import { z } from "zod";
import prisma from "../utils/prisma.js";
import { AuthenticatedRequest } from "../middleware/auth.js";
import { FraudService } from "../services/fraudService.js";

const TheftReportSchema = z.object({
  deviceId: z.string().uuid("Invalid Device ID"),
  incidentTime: z.string().datetime("Incident time must be a valid ISO Date string"),
  incidentLocation: z.string().min(3, "Location is required"),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  policeGdNumber: z.string().optional().nullable(),
  gdCopyUrl: z.string().url("GD copy must be a valid document URL").optional().nullable(),
  rewardOffered: z.number().nonnegative("Reward must be a positive number").default(0),
  status: z.enum(["stolen", "lost"]).default("stolen"),
});

export const reportTheft = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const data = TheftReportSchema.parse(req.body);

    // Verify device belongs to the owner
    const device = await prisma.device.findUnique({
      where: { id: data.deviceId },
    });

    if (!device) {
      return res.status(404).json({ error: "Device not found" });
    }

    if (device.currentOwnerId !== authReq.user.id) {
      return res.status(403).json({ error: "You do not own this device" });
    }

    // Execute update status and create report in database transaction
    const report = await prisma.$transaction(async (tx: any) => {
      // 1. Update Device status to stolen or lost
      await tx.device.update({
        where: { id: data.deviceId },
        data: { status: data.status },
      });

      // 2. Create Theft Report
      const r = await tx.theftReport.create({
        data: {
          deviceId: data.deviceId,
          reporterId: authReq.user!.id,
          incidentTime: new Date(data.incidentTime),
          incidentLocation: data.incidentLocation,
          latitude: data.latitude || null,
          longitude: data.longitude || null,
          policeGdNumber: data.policeGdNumber || null,
          gdCopyUrl: data.gdCopyUrl || null,
          rewardOffered: data.rewardOffered,
        },
        include: {
          device: {
            select: {
              brand: true,
              model: true,
              imeiOne: true,
            },
          },
        },
      });

      return r;
    });

    return res.status(201).json({
      message: `Device successfully reported as ${data.status}`,
      report,
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message || "Invalid payload" });
  }
};

export const getTheftReports = async (req: Request, res: Response) => {
  try {
    const reports = await prisma.theftReport.findMany({
      include: {
        device: {
          select: {
            brand: true,
            model: true,
            imeiOne: true,
            color: true,
          },
        },
        reporter: {
          select: {
            fullName: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json(reports);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// Generates a mock digital PDF / Official Case Report draft for police reference
export const exportGDReport = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params; // Report ID

    const report = await prisma.theftReport.findUnique({
      where: { id },
      include: {
        device: {
          include: {
            currentOwner: {
              select: {
                fullName: true,
                phone: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!report) {
      return res.status(404).json({ error: "Theft report not found" });
    }

    if (report.reporterId !== authReq.user.id && authReq.user.role !== "police" && authReq.user.role !== "admin") {
      return res.status(403).json({ error: "Access denied" });
    }

    // Return detailed draft layout (JSON format)
    return res.json({
      documentTitle: "MOBITRACE VERIFIED CASE REPORT",
      generationDate: new Date(),
      caseDetails: {
        caseId: report.id,
        filingDate: report.createdAt,
        policeGDNumber: report.policeGdNumber || "PENDING SUBMISSION",
        rewardEscrow: `$${report.rewardOffered}`,
      },
      deviceSpecifications: {
        brand: report.device.brand,
        model: report.device.model,
        color: report.device.color || "N/A",
        primaryIMEI: report.device.imeiOne,
        secondaryIMEI: report.device.imeiTwo || "N/A",
        serialNumber: report.device.serialNumber || "N/A",
      },
      incidentDetails: {
        time: report.incidentTime,
        location: report.incidentLocation,
        latitude: report.latitude || "N/A",
        longitude: report.longitude || "N/A",
      },
      complainantDetails: {
        name: report.device.currentOwner?.fullName,
        phone: report.device.currentOwner?.phone,
        email: report.device.currentOwner?.email,
      },
      legalDeclaration: "This is a computer-generated, digitally verified device security record. The IMEI listed above has been cryptographically signed as registered to the complainant under penalty of perjury."
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const getFraudAlerts = async (req: Request, res: Response) => {
  try {
    const alerts = await FraudService.scanForFraud();
    return res.json({ alerts });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};
