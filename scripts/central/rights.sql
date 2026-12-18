-- Isolated rehearsal only. The venue's schedule can be restored without undoing grants or debits.
CREATE TABLE exhibition_grants(
 grant_id TEXT PRIMARY KEY, venue_id TEXT NOT NULL, offer_id TEXT,
 film_id TEXT NOT NULL, film_revision INTEGER NOT NULL, edition_id TEXT NOT NULL, room_id TEXT NOT NULL,
 starts TEXT NOT NULL, ends TEXT NOT NULL CHECK(ends>=starts),
 admission TEXT NOT NULL CHECK(admission IN ('free','paid','either')),
 quota INTEGER CHECK(quota BETWEEN 1 AND 10000),
 holder TEXT NOT NULL, reference TEXT NOT NULL, revoked_reason TEXT,
 UNIQUE(grant_id,venue_id), UNIQUE(venue_id,film_id,reference),
 FOREIGN KEY(offer_id,venue_id) REFERENCES deliveries,
 FOREIGN KEY(offer_id,film_id) REFERENCES offer_films(offer_id,film_id),
 FOREIGN KEY(venue_id,room_id) REFERENCES rooms,
 FOREIGN KEY(film_id,film_revision) REFERENCES film_revisions,
 FOREIGN KEY(film_id,edition_id) REFERENCES editions
) STRICT;
CREATE TABLE rights_debits(
 grant_id TEXT NOT NULL, venue_id TEXT NOT NULL, screening_id TEXT NOT NULL, program_id TEXT NOT NULL,
 local_day TEXT NOT NULL, local_time TEXT NOT NULL, price_cents INTEGER NOT NULL,
 PRIMARY KEY(venue_id,screening_id),
 FOREIGN KEY(grant_id,venue_id) REFERENCES exhibition_grants(grant_id,venue_id)
) STRICT;
CREATE INDEX debits_by_grant ON rights_debits(grant_id);
CREATE TABLE rights_log(
 seq INTEGER PRIMARY KEY, actor TEXT NOT NULL, request_id TEXT NOT NULL, fingerprint TEXT NOT NULL,
 grant_id TEXT NOT NULL REFERENCES exhibition_grants,
 action TEXT NOT NULL CHECK(action IN ('issue','schedule','revoke')),
 result_revision INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(actor,request_id)
) STRICT;
CREATE INDEX history_by_grant ON rights_log(grant_id);
CREATE VIEW grant_status AS
 SELECT g.*,v.zone,v.name venue,p.alias,r.name room,r.enabled,e.label edition,f.title,o.cycle,
  (SELECT count(*) FROM rights_debits x WHERE x.grant_id=g.grant_id) used,
  CASE WHEN g.offer_id IS NULL THEN 1 WHEN d.decision='accept' AND d.withdrawn=0
   AND i.film_revision=g.film_revision THEN 1 ELSE 0 END accepted
 FROM exhibition_grants g JOIN venues v USING(venue_id) JOIN venue_profiles p USING(venue_id)
 JOIN rooms r USING(venue_id,room_id) JOIN editions e USING(film_id,edition_id)
 JOIN film_revisions f USING(film_id,film_revision)
 LEFT JOIN deliveries d USING(offer_id,venue_id) LEFT JOIN offers o USING(offer_id)
 LEFT JOIN offer_films i ON i.offer_id=g.offer_id AND i.film_id=g.film_id;
CREATE VIEW licensed_slots AS
 SELECT s.venue_id,s.screening_id,s.local_day,g.ends
 FROM screenings s JOIN rights_debits x USING(venue_id,screening_id,program_id,local_day,local_time)
 JOIN programs p USING(venue_id,program_id,room_id,price_cents)
 JOIN grant_status g USING(grant_id,venue_id,room_id,film_id,film_revision,edition_id)
 WHERE s.cancelled=0 AND g.accepted=1 AND g.enabled=1 AND g.revoked_reason IS NULL
  AND s.local_day BETWEEN g.starts AND g.ends AND (g.quota IS NULL OR g.used<=g.quota)
  AND (g.admission='either' OR (g.admission='free' AND p.price_cents=0) OR (g.admission='paid' AND p.price_cents>0));
