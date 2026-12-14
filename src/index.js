import 'dotenv/config';
import { Client, GatewayIntentBits } from 'discord.js';
import { initializeDatabase } from './database/client.js';
import { registerInteractions } from './events/interaction-create.js';
await initializeDatabase();
const bot = new Client({ intents: [GatewayIntentBits.Guilds] });
registerInteractions(bot);
bot.once('ready', () => console.log('Bot ready'));
await bot.login(process.env.DISCORD_TOKEN);
