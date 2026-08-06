import { Router } from 'express';
import { PaymentController } from './payment.controller';

const router = Router();
const controller = new PaymentController();

// Webhook is public (so payment gateways can post events)
router.post('/webhook', controller.receiveWebhook);

// Allow public access for table sessions (customer checkout)
router.post('/', controller.processPayment);
router.get('/session/:sessionId', controller.getPayments);

export default router;
