-- Append-only editorial history in the isolated database.
CREATE TABLE culture_texts(
 edition INTEGER PRIMARY KEY, entry TEXT NOT NULL,
 kind TEXT NOT NULL, title TEXT NOT NULL, author TEXT NOT NULL, credits TEXT NOT NULL,
 sources TEXT NOT NULL, tags TEXT NOT NULL, body TEXT NOT NULL,
 starts TEXT NOT NULL, ends TEXT NOT NULL CHECK(starts<=ends),
 venue_id TEXT REFERENCES venues, offer_id TEXT REFERENCES offers,
 film_id TEXT, film_revision INTEGER,
 CHECK((film_id IS NULL)=(film_revision IS NULL)),
 FOREIGN KEY(film_id,film_revision) REFERENCES film_revisions,
 FOREIGN KEY(offer_id,film_id) REFERENCES offer_films(offer_id,film_id),
 UNIQUE(entry,edition)
) STRICT;
CREATE TABLE culture_log(
 seq INTEGER PRIMARY KEY, entry TEXT NOT NULL, edition INTEGER NOT NULL,
 actor TEXT NOT NULL, request_id TEXT NOT NULL, fingerprint TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('save','publish','withdraw')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(actor,request_id),
 FOREIGN KEY(entry,edition) REFERENCES culture_texts(entry,edition)
) STRICT;
CREATE INDEX culture_events ON culture_log(entry,seq);
CREATE VIEW culture_live AS
 SELECT t.*,f.title film,f.year,o.cycle,l.seq
 FROM culture_log l JOIN culture_texts t USING(entry,edition)
 LEFT JOIN film_revisions f USING(film_id,film_revision)
 LEFT JOIN offers o USING(offer_id)
 WHERE l.action='publish' AND NOT EXISTS (
  SELECT 1 FROM culture_log n WHERE n.entry=l.entry AND n.seq>l.seq AND n.action!='save'
 );
