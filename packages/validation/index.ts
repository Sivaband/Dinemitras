import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export const orderItemInputSchema = z.object({
  menuItemId: z.string().uuid(),
  quantity: z.number().int().positive(),
  variantId: z.string().uuid().optional(),
  addonIds: z.array(z.string().uuid()).optional(),
  notes: z.string().optional()
});

export const createOrderSchema = z.object({
  sessionId: z.string().uuid(),
  tableId: z.string().uuid(),
  items: z.array(orderItemInputSchema).min(1)
});

export const updateTableStatusSchema = z.object({
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'BILL_REQUESTED', 'CLEANING', 'RESERVED'])
});

export const offlineOrderSyncSchema = z.object({
  offlineUuid: z.string().uuid(),
  tableId: z.string().uuid(),
  sessionId: z.string().uuid(),
  billNumber: z.string(),
  items: z.array(orderItemInputSchema).min(1),
  source: z.string().optional(),
  createdAt: z.string()
});

export const offlinePaymentSyncSchema = z.object({
  offlineUuid: z.string().uuid(),
  sessionId: z.string().uuid(),
  billNumber: z.string(),
  amount: z.number().positive(),
  method: z.string(),
  transactionId: z.string().optional(),
  paidAt: z.string()
});
