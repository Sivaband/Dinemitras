import { Router } from 'express';
import { authRoutes } from '../modules/auth';
import { restaurantRoutes } from '../modules/restaurant';
import { tableRoutes } from '../modules/table';
import { menuRoutes } from '../modules/menu';
import { orderRoutes } from '../modules/order';
import { inventoryRoutes } from '../modules/inventory';
import { paymentRoutes } from '../modules/payment';
import { offlineRoutes } from '../modules/offline';
import { auditRoutes } from '../modules/audit';

const router = Router();

router.use('/auth', authRoutes);
router.use('/restaurants', restaurantRoutes);
router.use('/tables', tableRoutes);
router.use('/menus', menuRoutes);
router.use('/orders', orderRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/payments', paymentRoutes);
router.use('/offline', offlineRoutes);
router.use('/audit', auditRoutes);

export default router;
