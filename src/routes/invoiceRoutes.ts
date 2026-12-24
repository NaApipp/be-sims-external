import { Router } from "express";
import { authMiddleware } from "../lib/middleware/authMiddleware";
import { validate } from "../lib/middleware/validate";
import {
  createInvoice,
  getInvoicePdf,
  getInvoiceStats,
  getInvoices,
  payInvoice,
  previewInvoice,
  sendInvoiceReminder,
} from "../controllers/invoicesController";
import {
  createInvoiceSchema,
  payInvoiceSchema,
  previewInvoiceSchema,
  sendReminderSchema,
} from "../schema/invoice.schema";

const router = Router();

router.post(
  "/invoices/preview",
  authMiddleware,
  validate(previewInvoiceSchema),
  previewInvoice,
);
router.get("/invoices/stats", authMiddleware, getInvoiceStats);
router.get("/invoices", authMiddleware, getInvoices);
router.post(
  "/invoices",
  authMiddleware,
  validate(createInvoiceSchema),
  createInvoice,
);
router.get("/invoices/:id/pdf", authMiddleware, getInvoicePdf);
router.post(
  "/invoices/:id/payments",
  authMiddleware,
  validate(payInvoiceSchema),
  payInvoice,
);
router.post(
  "/invoices/:id/reminders",
  authMiddleware,
  validate(sendReminderSchema),
  sendInvoiceReminder,
);

export default router;
