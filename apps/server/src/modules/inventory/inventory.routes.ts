import { Router } from 'express';
import { InventoryController } from './inventory.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';
import { authorizeRoles } from '../../middleware/rbac.middleware';

const router = Router();
const controller = new InventoryController();

router.use(authenticateJWT);

router.get('/', authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.getInventory);
router.post('/', authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.createIngredient);
router.post('/adjust', authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.adjustStock);

export default router;
