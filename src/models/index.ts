import User from './User';
import Room from './Room';
import UserRoom from './UserRoom';
import PetStatus from './PetStatus';
import PetType from './PetType';

// Define model associations
User.hasMany(UserRoom, { foreignKey: 'userId', as: 'roomMemberships' });
UserRoom.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Room.hasMany(UserRoom, { foreignKey: 'roomId', as: 'members' });
Room.belongsTo(User, { foreignKey: 'ownerId', as: 'owner' });
UserRoom.belongsTo(Room, { foreignKey: 'roomId', as: 'room' });

User.hasOne(PetStatus, { foreignKey: 'userId', as: 'petStatus' });
PetStatus.belongsTo(User, { foreignKey: 'userId', as: 'user' });

PetStatus.belongsTo(Room, { foreignKey: 'roomId', as: 'room' });

export { User, Room, UserRoom, PetStatus, PetType };

export async function syncModels(): Promise<void> {
  await User.sync({ alter: true });
  await Room.sync({ alter: true });
  await UserRoom.sync({ alter: true });
  await PetStatus.sync({ alter: true });
  await PetType.sync({ alter: true });
}
