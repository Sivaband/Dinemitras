import { Router } from 'express';
import { AuditController } from './audit.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';
import { authorizeRoles } from '../../middleware/rbac.middleware';

const router = Router();
const controller = new AuditController();

router.get('/', authenticateJWT, authorizeRoles('super_admin', 'restaurant_admin', 'manager'), controller.getLogs);

export default router;
