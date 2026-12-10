-- An exercise's duration is optional: some exercises, such as Tietoiskut, have
-- no natural length. Imports wrote 0 for "not set", which the exercise form
-- rejects (it accepts 1-255), so those exercises couldn't be saved. NULL now
-- means "not set", and the existing 0s become NULL.
ALTER TABLE "exercises" ALTER COLUMN "duration" DROP NOT NULL;

UPDATE "exercises" SET "duration" = NULL WHERE "duration" = 0;
