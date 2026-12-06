ALTER TABLE catalog ADD COLUMN updated_by TEXT;
--> statement-breakpoint
ALTER TABLE catalog ADD COLUMN change_action TEXT;
--> statement-breakpoint
CREATE TABLE catalog_history (revision INTEGER PRIMARY KEY, payload TEXT NOT NULL, archived_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), actor TEXT NOT NULL, action TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL);
--> statement-breakpoint
CREATE TRIGGER catalog_backup BEFORE UPDATE ON catalog BEGIN
 INSERT INTO catalog_history(revision,payload,actor,action) VALUES(OLD.revision,OLD.payload,COALESCE(NEW.updated_by,'Sistema'),COALESCE(NEW.change_action,'Actualizar cartelera'));
 DELETE FROM catalog_history WHERE revision NOT IN (SELECT revision FROM catalog_history ORDER BY revision DESC LIMIT 100);
 INSERT INTO audit_log(actor,action,target) VALUES(COALESCE(NEW.updated_by,'Sistema'),COALESCE(NEW.change_action,'Actualizar cartelera'),'Versión '||NEW.revision);
END;
--> statement-breakpoint
CREATE TRIGGER audit_limit AFTER INSERT ON audit_log BEGIN
 DELETE FROM audit_log WHERE id NOT IN (SELECT id FROM audit_log ORDER BY id DESC LIMIT 1000);
END;
