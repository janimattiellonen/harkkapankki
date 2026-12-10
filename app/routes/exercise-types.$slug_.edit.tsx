import {
  data,
  redirect,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  type MetaFunction,
  type ShouldRevalidateFunctionArgs,
} from 'react-router';
import { useActionData, useLoaderData } from 'react-router';
import EditExerciseTypePage from '~/pages/EditExerciseTypePage';
import { exerciseTypeSchema } from '~/schemas/exerciseType';
import {
  deleteExerciseType,
  ExerciseTypeInUseError,
  fetchExerciseTypeEditor,
  InvalidParentError,
  updateExerciseType,
} from '~/services/exerciseTypes.server';
import { getDefaultLocale } from '~/utils/locale.server';
import { parseData } from '~/utils/validation';

export const meta: MetaFunction<typeof loader> = ({ data: loaderData }) => {
  if (!loaderData?.exerciseType) {
    return [{ title: 'Exercise type not found - Harkkapankki' }];
  }
  return [{ title: `Edit ${loaderData.exerciseType.nameFi} - Harkkapankki` }];
};

export async function loader({ params }: LoaderFunctionArgs) {
  const editor = await fetchExerciseTypeEditor(params.slug!, getDefaultLocale());
  if (!editor) {
    throw new Response('Exercise type not found', { status: 404 });
  }
  return editor;
}

export async function action({ request, params }: ActionFunctionArgs) {
  const editor = await fetchExerciseTypeEditor(params.slug!, getDefaultLocale());
  if (!editor) {
    throw new Response('Exercise type not found', { status: 404 });
  }
  const { id } = editor.exerciseType;

  const formData = await request.formData();

  if (formData.get('intent') === 'delete') {
    try {
      await deleteExerciseType(id);
    } catch (error) {
      if (error instanceof ExerciseTypeInUseError) {
        // shouldRevalidate reloads the usage, so the page lists what's in the way.
        return data({ errors: undefined, deleteBlocked: true }, { status: 409 });
      }
      throw error;
    }
    return redirect('/exercise-types');
  }

  const result = parseData(exerciseTypeSchema, Object.fromEntries(formData));
  if (!result.success) {
    return data({ errors: result.errors, deleteBlocked: false }, { status: 400 });
  }

  try {
    await updateExerciseType(id, result.data);
  } catch (error) {
    if (error instanceof InvalidParentError) {
      return data({ errors: { parentId: error.message }, deleteBlocked: false }, { status: 400 });
    }
    throw error;
  }

  return redirect('/exercise-types');
}

// React Router skips reloading after a 4xx action. A refused delete means the
// usage on the page is stale, so reload it then too.
export function shouldRevalidate({
  actionResult,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  return actionResult?.deleteBlocked === true || defaultShouldRevalidate;
}

export default function EditExerciseTypeRoute() {
  const { exerciseType, parentOptions, usage } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <EditExerciseTypePage
      key={exerciseType.id}
      exerciseType={exerciseType}
      parentOptions={parentOptions}
      usage={usage}
      errors={actionData?.errors}
      deleteBlocked={actionData?.deleteBlocked}
    />
  );
}
