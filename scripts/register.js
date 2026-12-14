import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { loadPlugins } from '../src/core/loader.js';
const commands=(await loadPlugins()).flatMap(p=>p.commands||[]);
await new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN).put(Routes.applicationCommands(process.env.APPLICATION_ID), { body: commands });
console.log('Commands registered');
