import { Request, Response } from "express";
import { z } from "zod";
import prisma from "../utils/prisma.js";
import { AuthenticatedRequest } from "../middleware/auth.js";
import { NotificationService } from "../services/notificationService.js";

// Validation Schemas
const RegisterDeviceSchema = z.object({
  imeiOne: z.string().length(15, "IMEI must be exactly 15 digits"),
  imeiTwo: z.string().length(15, "IMEI must be exactly 15 digits").optional().nullable(),
  serialNumber: z.string().optional().nullable(),
  brand: z.string().min(1),
  model: z.string().min(1),
  color: z.string().optional().nullable(),
  originalInvoiceUrl: z.string().url("Invoice link must be a valid URL").optional().nullable(),
});

export const registerDevice = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const data = RegisterDeviceSchema.parse(req.body);

    // Check if IMEI is already registered
    const existingDevice = await prisma.device.findFirst({
      where: {
        OR: [
          { imeiOne: data.imeiOne },
          ...(data.imeiTwo ? [{ imeiOne: data.imeiTwo }, { imeiTwo: data.imeiTwo }] : []),
          { imeiTwo: data.imeiOne }
        ],
      },
    });

    if (existingDevice) {
      return res.status(400).json({ error: "A device with this IMEI is already registered" });
    }

    const device = await prisma.device.create({
      data: {
        imeiOne: data.imeiOne,
        imeiTwo: data.imeiTwo || null,
        serialNumber: data.serialNumber || null,
        brand: data.brand,
        model: data.model,
        color: data.color || null,
        originalInvoiceUrl: data.originalInvoiceUrl || null,
        currentOwnerId: authReq.user.id,
        status: "clean",
      },
    });

    return res.status(201).json({
      message: "Device registered successfully",
      device,
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message || "Invalid payload" });
  }
};

export const searchIMEI = async (req: Request, res: Response) => {
  try {
    const { imei } = req.params;

    if (!imei || imei.length < 14 || imei.length > 16) {
      return res.status(400).json({ error: "Please provide a valid 15-digit IMEI" });
    }

    // Find the device
    const device = await prisma.device.findFirst({
      where: {
        OR: [
          { imeiOne: imei },
          { imeiTwo: imei }
        ]
      },
      include: {
        currentOwner: {
          select: {
            fullName: true,
            email: true,
            phone: true,
          }
        }
      }
    });

    // Mock geolocation details for search logs (in real-world, we would use IP geolocator APIs)
    const mockCities = ["Dhaka", "Chittagong", "Sylhet", "Rajshahi", "Khulna"];
    const randomCity = mockCities[Math.floor(Math.random() * mockCities.length)];
    const randomLat = 23.6850 + (Math.random() - 0.5) * 2.0;
    const randomLong = 90.3563 + (Math.random() - 0.5) * 2.0;

    // Log the search query in database
    await prisma.searchLog.create({
      data: {
        searchedImei: imei,
        searcherIp: req.ip || "127.0.0.1",
        approxCity: randomCity,
        approxLatitude: randomLat,
        approxLongitude: randomLong,
      }
    });

    if (!device) {
      return res.json({
        status: "not_registered",
        message: "This device is not registered in MobiTrace database. Trade with caution.",
        imei,
      });
    }

    // Trigger alert if reported stolen or lost
    if ((device.status === "stolen" || device.status === "lost") && device.currentOwner) {
      NotificationService.alertOwnerOnSearch(
        device.currentOwner.fullName,
        device.currentOwner.phone,
        device.currentOwner.email,
        `${device.brand} ${device.model}`,
        randomCity,
        req.ip || "127.0.0.1"
      ).catch(err => console.error("Failed to send alert notification:", err));
    }

    return res.json({
      status: device.status,
      message: device.status === "clean" 
        ? "This device is registered and clean." 
        : `WARNING: This device has been reported as ${device.status.toUpperCase()}!`,
      device: {
        brand: device.brand,
        model: device.model,
        color: device.color,
        status: device.status,
        owner: device.status === "clean" ? undefined : {
          name: device.currentOwner?.fullName,
          phone: device.currentOwner?.phone,
        }
      }
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const getMyDevices = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const devices = await prisma.device.findMany({
      where: { currentOwnerId: authReq.user.id }
    });

    return res.json(devices);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// Retrieve logs of searches for a device (Only accessible by owner)
export const getDeviceSearchLogs = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params; // Device ID

    const device = await prisma.device.findUnique({ where: { id } });
    if (!device) {
      return res.status(404).json({ error: "Device not found" });
    }

    if (device.currentOwnerId !== authReq.user.id && authReq.user.role !== "admin") {
      return res.status(403).json({ error: "You are not the owner of this device" });
    }

    // Get search logs that match IMEI 1 or IMEI 2 of this device
    const logs = await prisma.searchLog.findMany({
      where: {
        OR: [
          { searchedImei: device.imeiOne },
          ...(device.imeiTwo ? [{ searchedImei: device.imeiTwo }] : [])
        ]
      },
      orderBy: { createdAt: "desc" }
    });

    return res.json({
      device: { brand: device.brand, model: device.model },
      logs,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};
