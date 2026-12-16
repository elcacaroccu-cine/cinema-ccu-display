-- Local experiment. Never add this file to the automatic deployment migrations.
CREATE TABLE central_meta (
 version INTEGER PRIMARY KEY CHECK(version=1)
) STRICT;
INSERT INTO central_meta VALUES(1);

CREATE TABLE films (
 film_id TEXT PRIMARY KEY,
 external_ref TEXT UNIQUE
) STRICT;
CREATE TABLE film_revisions (
 film_id TEXT NOT NULL REFERENCES films,
 film_revision INTEGER NOT NULL CHECK(film_revision>0),
 title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 300),
 year INTEGER CHECK(year BETWEEN 0 AND 2200),
 PRIMARY KEY(film_id,film_revision)
) STRICT;
CREATE TRIGGER immutable_revision BEFORE UPDATE ON film_revisions
BEGIN SELECT RAISE(ABORT,'immutable film revision'); END;
CREATE TRIGGER retain_revision BEFORE DELETE ON film_revisions
BEGIN SELECT RAISE(ABORT,'retained film revision'); END;
CREATE TABLE editions (
 film_id TEXT NOT NULL REFERENCES films,
 edition_id TEXT NOT NULL,
 label TEXT NOT NULL,
 minutes INTEGER CHECK(minutes BETWEEN 1 AND 1440),
 PRIMARY KEY(film_id,edition_id)
) STRICT;

CREATE TRIGGER immutable_edition BEFORE UPDATE ON editions
BEGIN SELECT RAISE(ABORT,'immutable edition'); END;

CREATE TABLE venues (
 venue_id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 zone TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0)
) STRICT;
CREATE TABLE rooms (
 venue_id TEXT NOT NULL REFERENCES venues,
 room_id TEXT NOT NULL,
 name TEXT NOT NULL,
 capacity INTEGER CHECK(capacity BETWEEN 1 AND 100000),
 enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
 PRIMARY KEY(venue_id,room_id),
 UNIQUE(venue_id,name)
) STRICT;
CREATE TABLE memberships (
 venue_id TEXT NOT NULL REFERENCES venues,
 principal TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('Administrador','Programación','Dulcería','Consulta')),
 active INTEGER NOT NULL CHECK(active IN (0,1)),
 PRIMARY KEY(venue_id,principal)
) STRICT;
CREATE TABLE assets (
 venue_id TEXT NOT NULL REFERENCES venues,
 asset_id TEXT NOT NULL,
 digest TEXT NOT NULL CHECK(length(digest)=64),
 mime TEXT NOT NULL,
 size INTEGER NOT NULL CHECK(size>0),
 PRIMARY KEY(venue_id,asset_id)
) STRICT;
CREATE TABLE programs (
 venue_id TEXT NOT NULL,
 program_id TEXT NOT NULL,
 room_id TEXT NOT NULL,
 film_id TEXT NOT NULL,
 film_revision INTEGER NOT NULL,
 edition_id TEXT NOT NULL,
 price_cents INTEGER NOT NULL CHECK(price_cents BETWEEN 0 AND 10000000000),
 rule TEXT NOT NULL CHECK(json_valid(rule)),
 asset_id TEXT,
 PRIMARY KEY(venue_id,program_id),
 UNIQUE(venue_id,program_id,room_id),
 FOREIGN KEY(venue_id,room_id) REFERENCES rooms(venue_id,room_id),
 FOREIGN KEY(film_id,film_revision) REFERENCES film_revisions(film_id,film_revision),
 FOREIGN KEY(film_id,edition_id) REFERENCES editions(film_id,edition_id),
 FOREIGN KEY(venue_id,asset_id) REFERENCES assets(venue_id,asset_id)
) STRICT;
CREATE INDEX programs_film ON programs(film_id,film_revision);
CREATE INDEX programs_asset ON programs(venue_id,asset_id);
CREATE TABLE screenings (
 venue_id TEXT NOT NULL,
 screening_id TEXT NOT NULL,
 program_id TEXT NOT NULL,
 room_id TEXT NOT NULL,
 local_day TEXT NOT NULL,
 local_time TEXT NOT NULL,
 starts_utc TEXT NOT NULL,
 cancelled INTEGER NOT NULL DEFAULT 0 CHECK(cancelled IN (0,1)),
 PRIMARY KEY(venue_id,screening_id),
 FOREIGN KEY(venue_id,program_id,room_id) REFERENCES programs(venue_id,program_id,room_id)
) STRICT;
CREATE UNIQUE INDEX occupied ON screenings(venue_id,room_id,starts_utc) WHERE cancelled=0;
CREATE INDEX schedule ON screenings(venue_id,local_day,local_time,program_id) WHERE cancelled=0;
CREATE INDEX by_program ON screenings(venue_id,program_id,room_id);
CREATE TABLE changes (
 venue_id TEXT NOT NULL REFERENCES venues,
 revision INTEGER NOT NULL,
 principal TEXT NOT NULL,
 request_id TEXT NOT NULL,
 fingerprint TEXT NOT NULL,
 action TEXT NOT NULL,
 result TEXT NOT NULL CHECK(json_valid(result)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(venue_id,revision),
 UNIQUE(venue_id,principal,request_id)
) STRICT;
CREATE TABLE snapshots (
 venue_id TEXT NOT NULL REFERENCES venues,
 backup_id TEXT NOT NULL,
 revision INTEGER NOT NULL,
 digest TEXT NOT NULL,
 created_by TEXT NOT NULL,
 PRIMARY KEY(venue_id,backup_id)
) STRICT;

-- Only the disposable central database has these settings.
CREATE TABLE clubs (
 club_id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 normalized TEXT NOT NULL UNIQUE
) STRICT;
CREATE TABLE venue_profiles (
 venue_id TEXT PRIMARY KEY REFERENCES venues,
 club_id TEXT NOT NULL REFERENCES clubs,
 alias TEXT NOT NULL UNIQUE,
 address TEXT NOT NULL
) STRICT;
CREATE INDEX club_venues ON venue_profiles(club_id);
CREATE TABLE venue_log (
 scope TEXT NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>0),
 venue_id TEXT NOT NULL REFERENCES venues,
 actor TEXT NOT NULL,
 request_id TEXT NOT NULL,
 fingerprint TEXT NOT NULL,
 action TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(scope,revision),
 UNIQUE(actor,request_id)
) STRICT;
