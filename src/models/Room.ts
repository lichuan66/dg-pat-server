import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';
import { RoomAttributes } from '../types';

interface RoomCreationAttributes extends Optional<RoomAttributes, 'id' | 'createdAt' | 'updatedAt'> {}

export class Room extends Model<RoomAttributes, RoomCreationAttributes> implements RoomAttributes {
  public id!: number;
  public name!: string;
  public ownerId!: number;
  public code!: string;
  public maxMembers!: number;
  public isPublic!: number;
  public status!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Room.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    ownerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    code: { type: DataTypes.STRING(10), allowNull: false, unique: true },
    maxMembers: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 50 },
    isPublic: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 1 },
    status: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 1 },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    tableName: 'rooms',
    timestamps: true,
    underscored: true,
  }
);

export default Room;
