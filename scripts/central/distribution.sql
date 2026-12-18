-- Optional, local rehearsal only. No audiovisual files or exhibition grants.
CREATE TABLE offers(
 offer_id TEXT PRIMARY KEY, cycle TEXT CHECK(length(cycle) BETWEEN 1 AND 120),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TABLE offer_films(
 offer_id TEXT NOT NULL REFERENCES offers, position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 10),
 film_id TEXT NOT NULL, film_revision INTEGER NOT NULL,
 PRIMARY KEY(offer_id,position), UNIQUE(offer_id,film_id),
 FOREIGN KEY(film_id,film_revision) REFERENCES film_revisions(film_id,film_revision)
) STRICT;
CREATE TABLE deliveries(
 offer_id TEXT NOT NULL REFERENCES offers, venue_id TEXT NOT NULL REFERENCES venues,
 decision TEXT CHECK(decision IN ('accept','decline')),
 withdrawn INTEGER NOT NULL DEFAULT 0 CHECK(withdrawn IN (0,1)),
 PRIMARY KEY(offer_id,venue_id)
) STRICT;
CREATE INDEX deliveries_by_venue ON deliveries(venue_id,offer_id);
CREATE TABLE distribution_log(
 seq INTEGER PRIMARY KEY, actor TEXT NOT NULL, request_id TEXT NOT NULL, fingerprint TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('register','revise','send','accept','decline','withdraw')),
 offer_id TEXT REFERENCES offers, venue_id TEXT, film_id TEXT, film_revision INTEGER,
 result_revision INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(actor,request_id),
 FOREIGN KEY(offer_id,venue_id) REFERENCES deliveries(offer_id,venue_id),
 FOREIGN KEY(film_id,film_revision) REFERENCES film_revisions(film_id,film_revision)
) STRICT;
