import { Router } from 'express';
import { TableController } from './table.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';
import { authorizeRoles } from '../../middleware/rbac.middleware';

const router = Router();
const controller = new TableController();

router.use(authenticateJWT);

router.get('/', controller.getTables);
router.post('/', authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.createTable);
router.put('/:id', authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.updateTable);

router.get('/:id/session', controller.getActiveSession);
router.post('/:id/session', controller.startSession);
router.post('/:id/session/end', authorizeRoles('super_admin', 'restaurant_admin', 'manager', 'cashier'), controller.endSession);

export default router;
