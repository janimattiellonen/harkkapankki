import {
  data,
  redirect,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import { useActionData, useLoaderData } from 'react-router';
import NewExerciseTypePage from '~/pages/NewExerciseTypePage';
import { exerciseTypeSchema } from '~/schemas/exerciseType';
import {
  createExerciseType,
  fetchExerciseTypeParentOptions,
  InvalidParentError,
} from '~/services/exerciseTypes.server';
import { getDefaultLocale } from '~/utils/locale.server';
import { parseData } from '~/utils/validation';

export const meta: MetaFunction = () => {
  return [{ title: 'New exercise type - Harkkapankki' }];
};

export async function loader({ request }: LoaderFunctionArgs) {
  const parentOptions = await fetchExerciseTypeParentOptions(getDefaultLocale());
  // A row's "Add subtype" link names the parent; an unknown one is ignored.
  const parent = new URL(request.url).searchParams.get('parent');
  const defaultParentId = parentOptions.some(option => option.id === parent) ? parent : null;
  return { parentOptions, defaultParentId };
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const result = parseData(exerciseTypeSchema, Object.fromEntries(formData));
  if (!result.success) {
    return data({ errors: result.errors }, { status: 400 });
  }

  try {
    await createExerciseType(result.data);
  } catch (error) {
    if (error instanceof InvalidParentError) {
      return data({ errors: { parentId: error.message } }, { status: 400 });
    }
    throw error;
  }

  return redirect('/exercise-types');
}

export default function NewExerciseTypeRoute() {
  const { parentOptions, defaultParentId } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <NewExerciseTypePage
      parentOptions={parentOptions}
      defaultParentId={defaultParentId}
      errors={actionData?.errors}
    />
  );
}
