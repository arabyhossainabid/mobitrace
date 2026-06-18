import { Request, Response } from "express";
import crypto from "crypto";
import { z } from "zod";
import prisma from "../utils/prisma.js";
import { AuthenticatedRequest } from "../middleware/auth.js";

const InitiateTransferSchema = z.object({
  deviceId: z.string().uuid("Invalid Device ID"),
  receiverEmailOrPhone: z.string().min(1, "Receiver identifier is required"),
});

const CompleteTransferSchema = z.object({
  handshakeToken: z.string().min(10, "Invalid handshake token"),
});

export const initiateTransfer = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { deviceId, receiverEmailOrPhone } = InitiateTransferSchema.parse(req.body);

    // Verify device exists and belongs to the current user
    const device = await prisma.device.findUnique({
      where: { id: deviceId },
    });

    if (!device) {
      return res.status(404).json({ error: "Device not found" });
    }

    if (device.currentOwnerId !== authReq.user.id) {
      return res.status(403).json({ error: "You do not own this device" });
    }

    if (device.status !== "clean") {
      return res.status(400).json({ error: `Cannot transfer ownership of a device flagged as '${device.status}'` });
    }

    // Find receiver
    const receiver = await prisma.user.findFirst({
      where: {
        OR: [
          { email: receiverEmailOrPhone },
          { phone: receiverEmailOrPhone },
        ],
      },
    });

    if (!receiver) {
      return res.status(404).json({ error: "Receiver account not found in MobiTrace" });
    }

    if (receiver.id === authReq.user.id) {
      return res.status(400).json({ error: "You cannot transfer ownership to yourself" });
    }

    // Generate cryptographic handshake token
    const handshakeToken = crypto.randomBytes(16).toString("hex");

    // Cancel any previous pending transfers for this device
    await prisma.transfer.updateMany({
      where: {
        deviceId,
        status: "pending",
      },
      data: {
        status: "declined",
      },
    });

    // Create the transfer record
    const transfer = await prisma.transfer.create({
      data: {
        deviceId,
        senderId: authReq.user.id,
        receiverId: receiver.id,
        status: "pending",
        handshakeToken,
      },
      include: {
        receiver: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
    });

    return res.status(201).json({
      message: "Transfer initiated successfully. Show this token or QR to the buyer.",
      handshakeToken,
      transfer,
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message || "Invalid payload" });
  }
};

export const completeTransfer = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { handshakeToken } = CompleteTransferSchema.parse(req.body);

    // Find the pending transfer
    const transfer = await prisma.transfer.findUnique({
      where: { handshakeToken },
      include: {
        device: true,
      },
    });

    if (!transfer) {
      return res.status(404).json({ error: "Invalid transfer handshake token" });
    }

    if (transfer.status !== "pending") {
      return res.status(400).json({ error: `This transfer request is already ${transfer.status}` });
    }

    if (transfer.receiverId !== authReq.user.id) {
      return res.status(403).json({ error: "You are not the designated receiver of this device" });
    }

    // Execute transfer in database transaction to update owner and finalize transfer log
    const updatedDevice = await prisma.$transaction(async (tx: any) => {
      // 1. Update device owner
      const dev = await tx.device.update({
        where: { id: transfer.deviceId },
        data: {
          currentOwnerId: authReq.user!.id,
          status: "clean", // Auto clean status on successful transfer
        },
      });

      // 2. Mark transfer as completed
      await tx.transfer.update({
        where: { id: transfer.id },
        data: {
          status: "completed",
          completedAt: new Date(),
        },
      });

      return dev;
    });

    return res.json({
      message: "Ownership transfer completed successfully. You are now the registered owner of the device.",
      device: updatedDevice,
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message || "Invalid payload" });
  }
};

export const getMyTransfers = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const transfers = await prisma.transfer.findMany({
      where: {
        OR: [
          { senderId: authReq.user.id },
          { receiverId: authReq.user.id },
        ],
      },
      include: {
        device: {
          select: {
            brand: true,
            model: true,
            imeiOne: true,
          },
        },
        sender: {
          select: { fullName: true, email: true },
        },
        receiver: {
          select: { fullName: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json(transfers);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};
