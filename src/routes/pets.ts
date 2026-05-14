import { Router } from 'express';
import * as petController from '../controllers/petController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get('/status/mine', petController.getMyStatus);
router.get('/status/:userId', petController.getUserStatus);
router.get('/types', petController.getPetTypes);
router.put('/mine', petController.switchPet);

export default router;
