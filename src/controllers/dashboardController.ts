import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import User from '../models/User';
import UserRoom from '../models/UserRoom';
import { sequelize } from '../config/database';

export async function stats(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const totalUsers = await User.count({ where: { status: 1 } });

    // Active rooms: rooms with at least one user currently in (leftAt IS NULL)
    const activeRooms = (await UserRoom.findAll({
      attributes: [[sequelize.fn('COUNT', sequelize.fn('DISTINCT', sequelize.col('room_id'))), 'count']],
      where: { leftAt: null },
      raw: true,
    }) as any)[0].count;

    // Online users: distinct users currently in any room
    const onlineUsers = (await UserRoom.findAll({
      attributes: [[sequelize.fn('COUNT', sequelize.fn('DISTINCT', sequelize.col('user_id'))), 'count']],
      where: { leftAt: null },
      raw: true,
    }) as any)[0].count;

    res.json({ data: { totalUsers, activeRooms, onlineUsers }, message: 'ok' });
  } catch (error) {
    next(error);
  }
}
