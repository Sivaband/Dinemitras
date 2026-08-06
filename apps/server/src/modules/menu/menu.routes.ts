import { Router } from 'express';
import { MenuController } from './menu.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';
import { authorizeRoles } from '../../middleware/rbac.middleware';

const router = Router();
const controller = new MenuController();

// Publicly readable endpoints (for customer guest scans)
router.get('/categories', controller.getCategories);
router.get('/items', controller.getItems);
router.get('/items/:id', controller.getItemById);
router.get('/addons', controller.getAddons);

// Authenticated/Write endpoints (for crew management)
router.post('/categories', authenticateJWT, authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.createCategory);
router.post('/items', authenticateJWT, authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.createItem);
router.put('/items/:id', authenticateJWT, authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.updateItem);
router.delete('/items/:id', authenticateJWT, authorizeRoles('super_admin', 'restaurant_admin'), controller.deleteItem);
router.post('/addons', authenticateJWT, authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.createAddon);

export default router;
