import { v4 as uuidv4 } from 'uuid';
import Room from '../models/Room';
import UserRoom from '../models/UserRoom';
import User from '../models/User';
import PetStatus from '../models/PetStatus';
import { AppError } from '../middleware/errorHandler';

function generateRoomCode(): string {
  return uuidv4().replace(/-/g, '').substring(0, 6).toUpperCase();
}

export async function createRoom(
  ownerId: number,
  data: { name: string; maxMembers?: number; isPublic?: boolean }
): Promise<Room> {
  const code = generateRoomCode();
  const room = await Room.create({
    name: data.name,
    ownerId,
    code,
    maxMembers: data.maxMembers || 50,
    isPublic: data.isPublic ? 1 : 0,
    status: 1,
  });

  await UserRoom.create({ userId: ownerId, roomId: room.id });
  return room;
}

export async function joinRoom(userId: number, roomId: number): Promise<void> {
  const room = await Room.findByPk(roomId);
  if (!room || room.status === 0) {
    throw new AppError(404, '房间不存在或已解散');
  }

  const membersCount = await UserRoom.count({
    where: { roomId, leftAt: null },
  });
  if (membersCount >= room.maxMembers) {
    throw new AppError(400, '房间已满');
  }

  const existing = await UserRoom.findOne({ where: { userId, roomId } });
  if (existing && !existing.leftAt) {
    return; // Already in the room, no error needed
  }

  if (existing && existing.leftAt) {
    existing.leftAt = null;
    existing.joinedAt = new Date();
    await existing.save();
  } else {
    await UserRoom.create({ userId, roomId });
  }

  await PetStatus.update({ roomId }, { where: { userId } });

  const petStatus = await PetStatus.findOne({ where: { userId } });
  if (!petStatus) {
    await PetStatus.create({ userId, roomId, petType: 'default', status: 'slacking', lastActiveAt: new Date() });
  }
}

export async function leaveRoom(userId: number, roomId: number): Promise<void> {
  const record = await UserRoom.findOne({ where: { userId, roomId, leftAt: null } });
  if (!record) {
    throw new AppError(400, '不在该房间中');
  }
  record.leftAt = new Date();
  await record.save();

  const remainingRooms = await UserRoom.findOne({ where: { userId, leftAt: null } });
  if (!remainingRooms) {
    await PetStatus.update({ roomId: null, status: 'slacking' }, { where: { userId } });
  }

  // Auto-disband if room is now empty
  const roomMembers = await UserRoom.count({ where: { roomId, leftAt: null } });
  if (roomMembers === 0) {
    await Room.update({ status: 0 }, { where: { id: roomId } });
  }
}

export async function getRoomList(page: number, pageSize: number): Promise<{ rows: any[]; count: number }> {
  const { count, rows } = await Room.findAndCountAll({
    where: { status: 1, isPublic: 1 },
    include: [
      { model: User, as: 'owner', attributes: ['id', 'username', 'nickname'] },
    ],
    order: [['createdAt', 'DESC']],
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });

  // Add online count per room
  const roomIds = rows.map((r) => r.id);
  const onlineCounts = await UserRoom.findAll({
    attributes: ['roomId', [UserRoom.sequelize!.fn('COUNT', 'id'), 'onlineCount']],
    where: { roomId: roomIds, leftAt: null },
    group: ['roomId'],
  });
  const countMap = new Map(onlineCounts.map((c: any) => [c.roomId, parseInt(c.get('onlineCount') as string)]));

  const enriched = rows.map((r) => {
    const json = r.toJSON();
    return { ...json, onlineCount: countMap.get(r.id) || 0 };
  });

  return { rows: enriched, count };
}

export async function getRoomDetail(roomId: number): Promise<any> {
  const room = await Room.findByPk(roomId, {
    include: [
      { model: User, as: 'owner', attributes: ['id', 'username', 'nickname', 'avatarUrl'] },
    ],
  });
  if (!room) {
    throw new AppError(404, '房间不存在');
  }

  const members = await UserRoom.findAll({
    where: { roomId, leftAt: null },
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'username', 'nickname', 'avatarUrl'],
      },
    ],
  });

  // Fetch pet statuses separately (more reliable than nested include)
  const memberIds = members.map((m: any) => m.userId);
  const statuses = await PetStatus.findAll({ where: { userId: memberIds } });
  const statusMap = new Map(statuses.map((s: any) => [s.userId, s]));

  const enriched = members.map((m: any) => {
    const json = m.toJSON();
    const status = statusMap.get(m.userId);
    return {
      ...json,
      petStatus: status
        ? { petType: status.petType, status: status.status, lastActiveAt: status.lastActiveAt }
        : { petType: 'default', status: 'slacking', lastActiveAt: null },
    };
  });

  return { room, members: enriched };
}
