-- DropForeignKey
ALTER TABLE "exercise_type_group_translations" DROP CONSTRAINT "exercise_type_group_translations_group_id_fkey";

-- DropForeignKey
ALTER TABLE "exercise_type_group_members" DROP CONSTRAINT "exercise_type_group_members_group_id_fkey";

-- DropForeignKey
ALTER TABLE "exercise_type_group_members" DROP CONSTRAINT "exercise_type_group_members_exercise_type_id_fkey";

-- DropTable
DROP TABLE "exercise_type_groups";

-- DropTable
DROP TABLE "exercise_type_group_translations";

-- DropTable
DROP TABLE "exercise_type_group_members";

