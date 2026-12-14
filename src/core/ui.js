export {button,panel,reply} from '../ui/panels.js';
export const sub=(name,description,options=[])=>({type:1,name,description,options});
export const id={type:4,name:'id',description:'Record ID',required:true};
export const admin=(name,options)=>({name,description:`Manage ${name}`,default_member_permissions:'8',options});
export function requireAdmin(i){if(!i.memberPermissions?.has('Administrator')||!(process.env.OPERATOR_IDS||'').split(',').map(x=>x.trim()).includes(i.user.id))throw Error('Operator access required.');}
export const select=(custom_id,options)=>({type:1,components:[{type:3,custom_id,options}]});
export function extra(p,...rows){p.components[0].components.push(...rows);return p;}
