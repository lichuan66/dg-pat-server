import { Router } from 'express';
import * as roomController from '../controllers/roomController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get('/', roomController.list);
router.post('/', roomController.create);
router.post('/join-by-code', roomController.joinByCode);
router.get('/:id', roomController.detail);
router.post('/:id/join', roomController.join);
router.post('/:id/leave', roomController.leave);
router.delete('/:id', roomController.remove);

export default router;
