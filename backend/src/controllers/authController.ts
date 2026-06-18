import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import prisma from "../utils/prisma.js";
import { AuthenticatedRequest } from "../middleware/auth.js";

// Validation Schemas
const RegisterSchema = z.object({
  email: z.string().email(),
  phone: z.string().min(10).max(15),
  password: z.string().min(6),
  fullName: z.string().min(2),
  nid: z.string().optional(),
  role: z.enum(["user", "shop_owner", "police", "admin"]).default("user"),
  // Shop specific fields
  shopName: z.string().optional(),
  licenseNumber: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
});

const LoginSchema = z.object({
  identifier: z.string(), // Can be email or phone
  password: z.string(),
});

export const register = async (req: Request, res: Response) => {
  try {
    const data = RegisterSchema.parse(req.body);

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: data.email }, { phone: data.phone }],
      },
    });

    if (existingUser) {
      return res.status(400).json({ error: "Email or phone number already registered" });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const nidHash = data.nid ? await bcrypt.hash(data.nid, 10) : null;

    // Use Prisma transaction to create user and shop details if registering as shop owner
    const result = await prisma.$transaction(async (tx: any) => {
      const newUser = await tx.user.create({
        data: {
          email: data.email,
          phone: data.phone,
          passwordHash,
          fullName: data.fullName,
          nidHash,
          role: data.role,
        },
      });

      if (data.role === "shop_owner") {
        if (!data.shopName || !data.licenseNumber || !data.address || !data.city) {
          throw new Error("Shop details are required for shop_owner role");
        }

        // Check unique license number
        const existingLicense = await tx.verifiedShop.findUnique({
          where: { licenseNumber: data.licenseNumber },
        });

        if (existingLicense) {
          throw new Error("License number already registered");
        }

        await tx.verifiedShop.create({
          data: {
            userId: newUser.id,
            shopName: data.shopName,
            licenseNumber: data.licenseNumber,
            address: data.address,
            city: data.city,
            isTrusted: false, // Must be verified by admin
          },
        });
      }

      return newUser;
    });

    // Return response (excluding password hash)
    const { passwordHash: _, nidHash: __, ...userResponse } = result;
    return res.status(201).json({
      message: "Registration successful",
      user: userResponse,
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message || "Invalid registration payload" });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const data = LoginSchema.parse(req.body);

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: data.identifier }, { phone: data.identifier }],
      },
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: "User account is suspended" });
    }

    const isValidPassword = await bcrypt.compare(data.password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const secret = process.env.JWT_SECRET || "super-secret-mobitrace-key-12345";
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      secret,
      { expiresIn: "7d" }
    );

    const { passwordHash: _, nidHash: __, ...userResponse } = user;
    return res.json({
      message: "Login successful",
      token,
      user: userResponse,
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message || "Invalid login payload" });
  }
};

// Admin route: Verify Shop
export const verifyShop = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const { id } = req.params; // VerifiedShop primary key ID

    const shop = await prisma.verifiedShop.findUnique({ where: { id } });
    if (!shop) {
      return res.status(404).json({ error: "Shop not found" });
    }

    const updatedShop = await prisma.verifiedShop.update({
      where: { id },
      data: { isTrusted: true },
    });

    return res.json({
      message: "Shop verified successfully",
      shop: updatedShop,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// Admin/Public route: List Shops
export const getShops = async (req: Request, res: Response) => {
  try {
    const shops = await prisma.verifiedShop.findMany({
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            phone: true,
          },
        },
      },
    });
    return res.json(shops);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};
