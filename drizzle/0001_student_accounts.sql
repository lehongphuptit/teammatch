CREATE TABLE student_accounts (
  actor TEXT PRIMARY KEY NOT NULL,
  student_code TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL
);
