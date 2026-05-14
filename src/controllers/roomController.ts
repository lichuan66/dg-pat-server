import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as roomService from '../services/roomService';
import Room from '../models/Room';

export async function list(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 10;
    const result = await roomService.getRoomList(page, pageSize);
    res.json({ data: result, message: 'ok' });
  } catch (error) {
    next(error);
  }
}

export async function create(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const room = await roomService.createRoom(req.user!.id, req.body);
    res.status(201).json({ data: room, message: '房间创建成功' });
  } catch (error) {
    next(error);
  }
}

export async function detail(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await roomService.getRoomDetail(parseInt(req.params.id));
    res.json({ data: result, message: 'ok' });
  } catch (error) {
    next(error);
  }
}

export async function join(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await roomService.joinRoom(req.user!.id, parseInt(req.params.id));
    res.json({ message: '已加入房间' });
  } catch (error) {
    next(error);
  }
}

export async function leave(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await roomService.leaveRoom(req.user!.id, parseInt(req.params.id));
    res.json({ message: '已离开房间' });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const room = await Room.findByPk(parseInt(req.params.id));
    if (!room) {
      res.status(404).json({ message: '房间不存在' });
      return;
    }
    if (room.ownerId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ message: '无权解散此房间' });
      return;
    }
    await room.update({ status: 0 });

    // Notify all users in this room to leave
    const io = req.app.get('io');
    if (io) {
      const roomKey = `room:${room.id}`;
      io.to(roomKey).emit('room:disbanded', { roomId: room.id });
      // Make connected sockets leave the room
      const sockets = await io.in(roomKey).fetchSockets();
      sockets.forEach((s: any) => s.leave(roomKey));
    }
    // Mark all members as left
    const { UserRoom: UR, PetStatus: PS } = require('../models');
    await UR.update({ leftAt: new Date() }, { where: { roomId: room.id, leftAt: null } });
    await PS.update({ roomId: null, status: 'slacking' }, { where: { roomId: room.id } });

    res.json({ message: '房间已解散' });
  } catch (error) {
    next(error);
  }
}

export async function joinByCode(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { code } = req.body;
    const room = await Room.findOne({ where: { code, status: 1 } });
    if (!room) {
      res.status(404).json({ message: '房间不存在或已解散' });
      return;
    }
    await roomService.joinRoom(req.user!.id, room.id);
    res.json({ data: room, message: '已加入房间' });
  } catch (error) {
    next(error);
  }
}
