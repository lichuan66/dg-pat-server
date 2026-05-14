import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import PetStatus from '../models/PetStatus';
import PetType from '../models/PetType';

export async function getMyStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = await PetStatus.findOne({ where: { userId: req.user!.id } });
    res.json({ data: status, message: 'ok' });
  } catch (error) {
    next(error);
  }
}

export async function getUserStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = await PetStatus.findOne({ where: { userId: parseInt(req.params.userId) } });
    if (!status) {
      res.status(404).json({ message: '未找到宠物状态' });
      return;
    }
    res.json({ data: status, message: 'ok' });
  } catch (error) {
    next(error);
  }
}

export async function getPetTypes(_req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const types = await PetType.findAll({
      where: { status: 1 },
      order: [['sortOrder', 'ASC']],
    });
    res.json({ data: types, message: 'ok' });
  } catch (error) {
    next(error);
  }
}

export async function switchPet(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { petType } = req.body;
    await PetStatus.update({ petType }, { where: { userId: req.user!.id } });
    res.json({ message: '宠物切换成功' });
  } catch (error) {
    next(error);
  }
}
