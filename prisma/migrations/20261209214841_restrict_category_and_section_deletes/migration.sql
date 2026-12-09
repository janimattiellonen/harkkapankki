-- DropForeignKey
ALTER TABLE "exercise_types" DROP CONSTRAINT "exercise_types_parentId_fkey";

-- DropForeignKey
ALTER TABLE "practice_session_section_items" DROP CONSTRAINT "practice_session_section_items_exercise_type_id_fkey";

-- DropForeignKey
ALTER TABLE "practice_session_section_items" DROP CONSTRAINT "practice_session_section_items_section_id_fkey";

-- AddForeignKey
ALTER TABLE "exercise_types" ADD CONSTRAINT "exercise_types_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "exercise_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_session_section_items" ADD CONSTRAINT "practice_session_section_items_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "sections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_session_section_items" ADD CONSTRAINT "practice_session_section_items_exercise_type_id_fkey" FOREIGN KEY ("exercise_type_id") REFERENCES "exercise_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
