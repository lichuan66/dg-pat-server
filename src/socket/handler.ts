import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import PetStatus from '../models/PetStatus';
import User from '../models/User';

interface AuthenticatedSocket extends Socket {
  userId?: number;
  roomId?: number;
}

const roomUsers = new Map<string, Set<number>>();

export function setupSocketHandlers(io: Server): void {
  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('未提供认证令牌'));
    }
    try {
      const decoded = jwt.verify(token, config.jwt.secret) as { id: number; username: string; role: string };
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('令牌无效'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    console.log(`[WS] User ${userId} connected (${socket.id})`);

    // Join a room
    socket.on('room:join', async (data: { roomId: number }) => {
      const roomKey = `room:${data.roomId}`;
      socket.join(roomKey);
      socket.roomId = data.roomId;

      // Track membership
      if (!roomUsers.has(roomKey)) {
        roomUsers.set(roomKey, new Set());
      }
      roomUsers.get(roomKey)!.add(userId);

      // Update pet status
      await PetStatus.update({ roomId: data.roomId }, { where: { userId } });
      const petStatus = await PetStatus.findOne({ where: { userId } });

      // Notify room
      const user = await User.findByPk(userId, {
        attributes: ['id', 'username', 'nickname', 'avatarUrl'],
      });
      io.to(roomKey).emit('room:update', {
        type: 'join',
        user,
        petStatus,
        onlineUsers: roomUsers.get(roomKey)!.size,
      });

      // Send full room state to the joining user
      const roomMembers = await PetStatus.findAll({
        where: { roomId: data.roomId },
        include: [
          { model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatarUrl'] },
        ],
      });
      socket.emit('room:state', { members: roomMembers, onlineCount: roomUsers.get(roomKey)!.size });
    });

    // Leave a room
    socket.on('room:leave', async (data: { roomId: number }) => {
      const roomKey = `room:${data.roomId}`;
      socket.leave(roomKey);
      socket.roomId = undefined;

      if (roomUsers.has(roomKey)) {
        roomUsers.get(roomKey)!.delete(userId);
        if (roomUsers.get(roomKey)!.size === 0) {
          roomUsers.delete(roomKey);
        }
      }

      const user = await User.findByPk(userId, {
        attributes: ['id', 'username', 'nickname', 'avatarUrl'],
      });
      io.to(roomKey).emit('room:update', {
        type: 'leave',
        user,
        onlineUsers: roomUsers.get(roomKey)?.size || 0,
      });
    });

    // Pet status update (from Electron client)
    socket.on('pet:status', async (data: { status: 'working' | 'slacking' }) => {
      await PetStatus.update(
        { status: data.status, lastActiveAt: new Date() },
        { where: { userId } }
      );

      // Look up user's current room from DB (socket may not have joined room)
      const ps = await PetStatus.findOne({ where: { userId } });
      const roomId = ps?.roomId || socket.roomId;
      if (roomId) {
        const roomKey = `room:${roomId}`;
        const user = await User.findByPk(userId, {
          attributes: ['id', 'username', 'nickname'],
        });
        io.to(roomKey).emit('pet:status_change', {
          userId,
          user,
          status: data.status,
          lastActiveAt: new Date(),
        });
      }
    });

    // Heartbeat
    socket.on('ping', async () => {
      await PetStatus.update(
        { lastActiveAt: new Date() },
        { where: { userId } }
      );
      socket.emit('pong');
    });

    // Disconnect
    socket.on('disconnect', async () => {
      console.log(`[WS] User ${userId} disconnected (${socket.id})`);

      // Look up room from DB in case socket.roomId isn't set (e.g. pet window socket)
      const ps = await PetStatus.findOne({ where: { userId } });
      const roomId = socket.roomId || ps?.roomId;

      if (roomId) {
        const roomKey = `room:${roomId}`;
        if (roomUsers.has(roomKey)) {
          roomUsers.get(roomKey)!.delete(userId);
          if (roomUsers.get(roomKey)!.size === 0) {
            roomUsers.delete(roomKey);
          }
        }

        // Mark user as left in user_rooms
        const UserRoom = require('../models/UserRoom').default;
        await UserRoom.update(
          { leftAt: new Date() },
          { where: { userId, roomId, leftAt: null } }
        );

        const user = await User.findByPk(userId, {
          attributes: ['id', 'username', 'nickname', 'avatarUrl'],
        });
        io.to(roomKey).emit('room:update', {
          type: 'leave',
          user,
          onlineUsers: roomUsers.get(roomKey)?.size || 0,
        });

        // Set the user's pet to slacking when they disconnect
        await PetStatus.update({ status: 'slacking', roomId: null }, { where: { userId } });
        io.to(roomKey).emit('pet:status_change', {
          userId,
          user,
          status: 'slacking',
          lastActiveAt: new Date(),
        });
      }
    });
  });
}
