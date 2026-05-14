import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';
import { PetStatusAttributes } from '../types';

interface PetStatusCreationAttributes extends Optional<PetStatusAttributes, 'id' | 'createdAt' | 'updatedAt'> {}

export class PetStatus extends Model<PetStatusAttributes, PetStatusCreationAttributes> implements PetStatusAttributes {
  public id!: number;
  public userId!: number;
  public roomId!: number | null;
  public petType!: string;
  public status!: 'working' | 'slacking';
  public lastActiveAt!: Date;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

PetStatus.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    roomId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    petType: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'default' },
    status: { type: DataTypes.ENUM('working', 'slacking'), allowNull: false, defaultValue: 'slacking' },
    lastActiveAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    tableName: 'pet_statuses',
    timestamps: true,
    underscored: true,
  }
);

export default PetStatus;
