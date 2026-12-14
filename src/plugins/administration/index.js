import {commands} from '../../commands/definitions.js';import {handleAdmin} from '../../commands/admin.js';import {requireAdmin} from '../../core/ui.js';
// Retain legacy pending-claim recovery commands, not legacy domain creation.
export default {commands:[{...commands[0],options:commands[0].options.filter(x=>['pending','approve','reject'].includes(x.name))}],match:i=>i.commandName==='subadmin',run(i,bot){requireAdmin(i);return handleAdmin(bot,i,i.options.getSubcommand(),i.options.getInteger('id'));}};
