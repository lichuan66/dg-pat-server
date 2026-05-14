import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import User from '../models/User';
import { AppError } from '../middleware/errorHandler';

function generateTokens(payload: { id: number; username: string; role: string }) {
  const accessToken = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.accessExpires,
  } as jwt.SignOptions);

  const refreshToken = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.refreshExpires,
  } as jwt.SignOptions);

  return { accessToken, refreshToken };
}

export async function registerUser(data: {
  username: string;
  password: string;
  nickname?: string;
  email?: string;
}): Promise<{ accessToken: string; refreshToken: string; user: Omit<User, 'passwordHash'> }> {
  const existing = await User.findOne({ where: { username: data.username } });
  if (existing) {
    throw new AppError(400, '用户名已存在');
  }

  if (data.email) {
    const emailExists = await User.findOne({ where: { email: data.email } });
    if (emailExists) {
      throw new AppError(400, '邮箱已被注册');
    }
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await User.create({
    username: data.username,
    passwordHash,
    nickname: data.nickname || data.username,
    email: data.email || '',
    role: 'user',
    status: 1,
  });

  const tokens = generateTokens({ id: user.id, username: user.username, role: user.role });

  const { passwordHash: _, ...userWithoutPassword } = user.toJSON();
  return { ...tokens, user: userWithoutPassword as any };
}

export async function loginUser(
  username: string,
  password: string,
  platform?: string
): Promise<{ accessToken: string; refreshToken: string; user: Omit<User, 'passwordHash'> }> {
  const user = await User.findOne({ where: { username } });
  if (!user) {
    throw new AppError(401, '用户名或密码错误');
  }

  if (user.status === 0) {
    throw new AppError(403, '账号已被禁用');
  }

  // Web 管理后台仅允许管理员登录
  if (platform === 'web' && user.role !== 'admin') {
    throw new AppError(403, '无权限登录管理后台，仅管理员可访问');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new AppError(401, '用户名或密码错误');
  }

  const tokens = generateTokens({ id: user.id, username: user.username, role: user.role });

  const { passwordHash: _, ...userWithoutPassword } = user.toJSON();
  return { ...tokens, user: userWithoutPassword as any };
}

export async function refreshAccessToken(
  refreshToken: string
): Promise<{ accessToken: string; refreshToken: string }> {
  try {
    const decoded = jwt.verify(refreshToken, config.jwt.secret) as {
      id: number;
      username: string;
      role: string;
    };

    const user = await User.findByPk(decoded.id);
    if (!user || user.status === 0) {
      throw new AppError(401, '用户不存在或已被禁用');
    }

    return generateTokens({ id: user.id, username: user.username, role: user.role });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(401, 'Refresh Token 无效或已过期');
  }
}
