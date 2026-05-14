export interface UserAttributes {
  id?: number;
  username: string;
  passwordHash: string;
  nickname?: string;
  email?: string;
  phone?: string;
  avatarUrl?: string;
  role: 'admin' | 'user';
  status: number;
  deletedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface RoomAttributes {
  id?: number;
  name: string;
  ownerId: number;
  code: string;
  maxMembers: number;
  isPublic: number;
  status: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserRoomAttributes {
  id?: number;
  userId: number;
  roomId: number;
  joinedAt?: Date;
  leftAt?: Date | null;
}

export interface PetStatusAttributes {
  id?: number;
  userId: number;
  roomId?: number | null;
  petType: string;
  status: 'working' | 'slacking';
  lastActiveAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PetTypeAttributes {
  id?: number;
  name: string;
  displayName: string;
  description?: string;
  workAnim: string;
  idleAnim: string;
  thumbnailUrl?: string;
  isDefault: number;
  sortOrder: number;
  status: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserPetAttributes {
  id?: number;
  userId: number;
  petTypeId: number;
  isActive: number;
  acquiredAt?: Date;
}

export interface LoginLogAttributes {
  id?: number;
  userId: number;
  ipAddress?: string;
  userAgent?: string;
  loginType: 'password' | 'wechat';
  createdAt?: Date;
}

export interface UserBindingAttributes {
  id?: number;
  userId: number;
  platform: 'wechat' | 'qq' | 'github';
  openId: string;
  unionId?: string;
  nickname?: string;
  avatarUrl?: string;
  boundAt?: Date;
}

export interface RefreshTokenAttributes {
  id?: number;
  userId: number;
  token: string;
  expiresAt: Date;
  revoked: number;
  createdAt?: Date;
}
