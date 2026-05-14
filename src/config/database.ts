import { Sequelize } from 'sequelize';
import { config } from './index';

export const sequelize = new Sequelize({
  host: config.db.host,
  port: config.db.port,
  database: config.db.database,
  username: config.db.username,
  password: config.db.password,
  dialect: 'mysql',
  logging: config.nodeEnv === 'development' ? console.log : false,
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    timestamps: true,
    underscored: true,
    paranoid: false,
  },
});

export async function initDatabase(): Promise<void> {
  try {
    await sequelize.authenticate();
    console.log('[DB] Connection established successfully.');
    // sequelize.sync syncs all registered models (registered via Model.init)
    // Models are registered when imported (see models/index.ts imported in app.ts)
    await sequelize.sync();
    console.log('[DB] Models synchronized.');
  } catch (error) {
    console.error('[DB] Unable to connect:', error);
    process.exit(1);
  }
}
