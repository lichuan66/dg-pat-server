import { Router } from 'express';
import * as userController from '../controllers/userController';
import { authMiddleware, adminMiddleware } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get('/', adminMiddleware, userController.list);
router.get('/:id', adminMiddleware, userController.detail);
router.post('/', adminMiddleware, userController.create);
router.put('/:id', adminMiddleware, userController.update);
router.delete('/:id', adminMiddleware, userController.remove);
router.put('/:id/status', adminMiddleware, userController.updateStatus);
router.put('/password/change', userController.changePassword);

export default router;
