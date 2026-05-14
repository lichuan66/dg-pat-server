import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';
import { PetTypeAttributes } from '../types';

interface PetTypeCreationAttributes extends Optional<PetTypeAttributes, 'id' | 'createdAt' | 'updatedAt'> {}

export class PetType extends Model<PetTypeAttributes, PetTypeCreationAttributes> implements PetTypeAttributes {
  public id!: number;
  public name!: string;
  public displayName!: string;
  public description!: string;
  public workAnim!: string;
  public idleAnim!: string;
  public thumbnailUrl!: string;
  public isDefault!: number;
  public sortOrder!: number;
  public status!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

PetType.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    displayName: { type: DataTypes.STRING(50), allowNull: false },
    description: { type: DataTypes.STRING(500), allowNull: true },
    workAnim: { type: DataTypes.STRING(200), allowNull: false },
    idleAnim: { type: DataTypes.STRING(200), allowNull: false },
    thumbnailUrl: { type: DataTypes.STRING(500), allowNull: true },
    isDefault: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 1 },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    tableName: 'pet_types',
    timestamps: true,
    underscored: true,
  }
);

export default PetType;
