import { isIP } from 'node:net';
export function validate(label, type, target) {
    label = label.trim().toLowerCase();
    target = target.trim().toLowerCase().replace(/\.$/, '');
    if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label) || ['www', 'mail', 'admin', 'api', 'ns1', 'ns2', 'autodiscover'].includes(label))
        throw Error('Nama subdomain tidak valid atau dicadangkan.');
    if (type === 'A' && isIP(target) !== 4 || type === 'AAAA' && isIP(target) !== 6 || type === 'CNAME' && (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(target) || isIP(target) || target.length > 253) || !['A', 'AAAA', 'CNAME'].includes(type))
        throw Error('Target DNS tidak valid.');
    return { label, type, target };
}
export function quota(start, used, now = Date.now()) { return !start || now - new Date(start).getTime() >= 86400000 ? { used: 0, reset: null } : { used, reset: new Date(new Date(start).getTime() + 86400000) }; }
