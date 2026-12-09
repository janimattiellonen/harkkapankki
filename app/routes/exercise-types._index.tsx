import type { MetaFunction } from 'react-router';
import { useLoaderData } from 'react-router';
import ExerciseTypesList from '~/pages/ExerciseTypesList';
import { fetchExerciseTypeList } from '~/services/exerciseTypes.server';
import { getDefaultLocale } from '~/utils/locale.server';

export const meta: MetaFunction = () => {
  return [{ title: 'Exercise types - Harkkapankki' }];
};

export async function loader() {
  const exerciseTypes = await fetchExerciseTypeList(getDefaultLocale());
  return { exerciseTypes };
}

export default function ExerciseTypesIndex() {
  const { exerciseTypes } = useLoaderData<typeof loader>();
  return <ExerciseTypesList exerciseTypes={exerciseTypes} />;
}
