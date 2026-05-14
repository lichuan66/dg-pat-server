import bcrypt from 'bcryptjs';
import User from '../models/User';
import { AppError } from '../middleware/errorHandler';
import { Op } from 'sequelize';

export async function getUserList(params: {
  page: number;
  pageSize: number;
  keyword?: string;
  status?: number;
  role?: string;
}): Promise<{ rows: User[]; count: number }> {
  const where: any = {};

  if (params.keyword) {
    where[Op.or] = [
      { username: { [Op.like]: `%${params.keyword}%` } },
      { nickname: { [Op.like]: `%${params.keyword}%` } },
      { email: { [Op.like]: `%${params.keyword}%` } },
      { phone: { [Op.like]: `%${params.keyword}%` } },
    ];
  }

  if (params.status !== undefined) {
    where.status = params.status;
  }

  if (params.role) {
    where.role = params.role;
  }

  const { count, rows } = await User.findAndCountAll({
    where,
    attributes: { exclude: ['passwordHash'] },
    order: [['createdAt', 'DESC']],
    limit: params.pageSize,
    offset: (params.page - 1) * params.pageSize,
  });

  return { rows, count };
}

export async function getUserById(id: number): Promise<User | null> {
  return User.findByPk(id, {
    attributes: { exclude: ['passwordHash'] },
  });
}

export async function createUser(data: {
  username: string;
  password: string;
  nickname?: string;
  email?: string;
  phone?: string;
  role?: string;
}): Promise<User> {
  const existing = await User.findOne({ where: { username: data.username } });
  if (existing) {
    throw new AppError(400, '用户名已存在');
  }

  if (data.email) {
    const emailExists = await User.findOne({ where: { email: data.email } });
    if (emailExists) {
      throw new AppError(400, '邮箱已被使用');
    }
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await User.create({
    username: data.username,
    passwordHash,
    nickname: data.nickname || data.username,
    email: data.email || '',
    phone: data.phone || '',
    role: data.role === 'admin' ? 'admin' : 'user',
    status: 1,
  });

  const { passwordHash: _, ...userWithoutPassword } = user.toJSON();
  return userWithoutPassword as any;
}

export async function updateUser(
  id: number,
  data: { nickname?: string; email?: string; phone?: string; avatarUrl?: string; role?: 'admin' | 'user' }
): Promise<User | null> {
  const user = await User.findByPk(id);
  if (!user) {
    throw new AppError(404, '用户不存在');
  }

  if (data.email && data.email !== user.email) {
    const emailExists = await User.findOne({ where: { email: data.email } });
    if (emailExists) {
      throw new AppError(400, '邮箱已被使用');
    }
  }

  if (data.phone && data.phone !== user.phone) {
    const phoneExists = await User.findOne({ where: { phone: data.phone } });
    if (phoneExists) {
      throw new AppError(400, '手机号已被使用');
    }
  }

  const updateData: { nickname?: string; email?: string; phone?: string; avatarUrl?: string; role?: 'admin' | 'user' } = {};
  if (data.nickname !== undefined) updateData.nickname = data.nickname;
  if (data.email !== undefined) updateData.email = data.email;
  if (data.phone !== undefined) updateData.phone = data.phone;
  if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl;
  if (data.role === 'admin' || data.role === 'user') updateData.role = data.role;
  await user.update(updateData);
  const { passwordHash: _, ...updated } = user.toJSON();
  return updated as any;
}

export async function deleteUser(id: number): Promise<void> {
  const user = await User.findByPk(id);
  if (!user) {
    throw new AppError(404, '用户不存在');
  }
  await user.destroy(); // soft delete
}

export async function updateUserStatus(id: number, status: number): Promise<void> {
  const user = await User.findByPk(id);
  if (!user) {
    throw new AppError(404, '用户不存在');
  }
  await user.update({ status });
}

export async function changePassword(id: number, oldPassword: string, newPassword: string): Promise<void> {
  const user = await User.findByPk(id);
  if (!user) {
    throw new AppError(404, '用户不存在');
  }

  const isValid = await bcrypt.compare(oldPassword, user.passwordHash);
  if (!isValid) {
    throw new AppError(400, '原密码错误');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await user.update({ passwordHash });
}
