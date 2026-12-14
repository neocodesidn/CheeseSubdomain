CREATE TABLE IF NOT EXISTS domains(id serial PRIMARY KEY, guild text NOT NULL, name text NOT NULL, zone text NOT NULL, forum text NOT NULL, thread text, enabled boolean DEFAULT true, deleted boolean DEFAULT false);
CREATE TABLE IF NOT EXISTS claims(id serial PRIMARY KEY, domain_id int REFERENCES domains(id), owner text NOT NULL, fqdn text NOT NULL, type text NOT NULL, target text NOT NULL, state text NOT NULL DEFAULT 'pending', cf_id text, created_at timestamptz DEFAULT now(), completed_at timestamptz);
CREATE UNIQUE INDEX IF NOT EXISTS claim_name ON claims(fqdn) WHERE state NOT IN ('deleted','rejected');
CREATE TABLE IF NOT EXISTS quotas(owner text PRIMARY KEY, started_at timestamptz, used int NOT NULL DEFAULT 0);

ALTER TABLE domains DROP CONSTRAINT IF EXISTS domains_name_key;
CREATE UNIQUE INDEX IF NOT EXISTS active_domain_name ON domains(name) WHERE NOT deleted;
ALTER TABLE domains ALTER COLUMN forum DROP NOT NULL;
CREATE TABLE IF NOT EXISTS panels(id serial PRIMARY KEY,guild text NOT NULL,channel text NOT NULL,log text NOT NULL,message text, UNIQUE(guild));
CREATE TABLE IF NOT EXISTS drafts(id text PRIMARY KEY,owner text NOT NULL,guild text NOT NULL,domain_id int,type text,payload jsonb,expires timestamptz NOT NULL DEFAULT now()+interval '15 minutes');
ALTER TABLE claims ADD COLUMN IF NOT EXISTS payload jsonb;
CREATE TABLE IF NOT EXISTS audit_events(id serial PRIMARY KEY,guild text NOT NULL,body text NOT NULL,created_at timestamptz DEFAULT now(),sent_at timestamptz);
