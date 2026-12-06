CREATE TABLE join_requests (
 id TEXT PRIMARY KEY, group_id TEXT NOT NULL REFERENCES recruiting_groups(id) ON DELETE CASCADE,
 actor TEXT NOT NULL, person TEXT NOT NULL, companion TEXT NOT NULL, note TEXT NOT NULL,
 status TEXT NOT NULL, UNIQUE(group_id,actor)
);
