import { Router } from 'express';
import { OfflineController } from './offline.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';
import { authorizeRoles } from '../../middleware/rbac.middleware';

const router = Router();
const controller = new OfflineController();

router.use(authenticateJWT);
router.use(authorizeRoles('super_admin', 'restaurant_admin', 'manager', 'cashier'));

router.post('/orders/sync', controller.syncOrders);
router.post('/payments/sync', controller.syncPayments);

export default router;
