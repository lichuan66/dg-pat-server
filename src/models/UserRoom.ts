import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';
import { UserRoomAttributes } from '../types';

interface UserRoomCreationAttributes extends Optional<UserRoomAttributes, 'id' | 'joinedAt'> {}

export class UserRoom extends Model<UserRoomAttributes, UserRoomCreationAttributes> implements UserRoomAttributes {
  public id!: number;
  public userId!: number;
  public roomId!: number;
  public joinedAt!: Date;
  public leftAt!: Date | null;
}

UserRoom.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    roomId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    joinedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    leftAt: { type: DataTypes.DATE, allowNull: true },
  },
  {
    sequelize,
    tableName: 'user_rooms',
    timestamps: false,
    underscored: true,
  }
);

export default UserRoom;
