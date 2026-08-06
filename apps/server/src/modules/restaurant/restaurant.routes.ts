import { Router } from 'express';
import { RestaurantController } from './restaurant.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';
import { authorizeRoles } from '../../middleware/rbac.middleware';

const router = Router();
const controller = new RestaurantController();

router.use(authenticateJWT);

router.get('/me', controller.getMyRestaurant);
router.put('/me', authorizeRoles('super_admin', 'restaurant_admin'), controller.updateMyRestaurant);

router.get('/branches', controller.getMyBranches);
router.post('/branches', authorizeRoles('super_admin', 'restaurant_admin'), controller.createBranch);
router.put('/branches/:id', authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.updateBranch);

export default router;
