import { Router } from 'express';
import { AuthController } from './auth.controller';
import { validateRequest } from '../../middleware/validate';
import { loginSchema } from '@dinemitras/validation';

const router = Router();
const controller = new AuthController();

router.post('/login', validateRequest(loginSchema), controller.login);
router.post('/register', controller.register);
router.post('/refresh', controller.refresh);

export default router;
