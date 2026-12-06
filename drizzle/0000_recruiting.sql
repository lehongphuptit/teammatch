CREATE TABLE recruiting_groups (
  id TEXT PRIMARY KEY NOT NULL,
  course INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  capacity INTEGER NOT NULL,
  preferences TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE recruiting_members (
  course INTEGER NOT NULL,
  participant TEXT NOT NULL,
  group_id TEXT NOT NULL REFERENCES recruiting_groups(id),
  display_name TEXT NOT NULL,
  companion TEXT NOT NULL DEFAULT '',
  PRIMARY KEY(course, participant)
);
--> statement-breakpoint
CREATE INDEX recruiting_members_by_group ON recruiting_members(group_id);
