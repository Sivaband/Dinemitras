import { Router } from 'express';
import { OrderController } from './order.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';
import { authorizeRoles } from '../../middleware/rbac.middleware';
import { validateRequest } from '../../middleware/validate';
import { createOrderSchema } from '@dinemitras/validation';

const router = Router();
const controller = new OrderController();

// Place order (Public for customer guest scanning, or crew members)
router.post('/', validateRequest(createOrderSchema), controller.placeOrder);
router.get('/:id', controller.getOrderById);

// Protected routes (for crew management, active lists, and KDS)
router.get('/', authenticateJWT, authorizeRoles('super_admin', 'restaurant_admin', 'manager', 'cashier', 'kitchen', 'waiter'), controller.getOrders);
router.put('/kot-items/:itemId/status', authenticateJWT, authorizeRoles('super_admin', 'restaurant_admin', 'manager', 'kitchen', 'cashier', 'waiter'), controller.updateKOTItemStatus);

export default router;
