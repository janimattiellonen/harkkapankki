import {
  data,
  redirect,
  redirectDocument,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import { useActionData, useLoaderData } from 'react-router';
import EditPractiseSessionPage from '~/pages/EditPractiseSessionPage';
import {
  deletePracticeSession,
  fetchPracticeSessionById,
  updatePracticeSession,
} from '~/services/practiceSessions.server';
import { fetchSectionsForPractiseSession } from '~/services/sections.server';
import { UNKNOWN_EXERCISE_MESSAGE, UnknownExerciseError } from '~/services/sessionItems.server';
import { practiceSessionItemsSchema } from '~/schemas/practiceSession';
import { getDefaultLocale } from '~/utils/locale.server';
import { helsinkiWallClockToUtc } from '~/utils/timezone';
import { parseData } from '~/utils/validation';

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  if (!data?.session) {
    return [{ title: 'Practice Session Not Found - Harkkapankki' }];
  }
  return [{ title: `Edit ${data.session.name || 'Practice Session'} - Harkkapankki` }];
};

export async function action({ request, params }: ActionFunctionArgs) {
  const formData = await request.formData();
  const intent = formData.get('intent');

  if (intent === 'delete') {
    try {
      await deletePracticeSession(params.id!);
      return redirectDocument('/practise-sessions?deleted=true');
    } catch {
      return data(
        {
          success: false,
          message: 'Failed to delete practice session. Please try again.',
        },
        { status: 500 }
      );
    }
  }

  const name = formData.get('name') as string;
  const description = formData.get('description') as string;
  const sessionLength = parseInt(formData.get('sessionLength') as string, 10);
  const itemsResult = parseData(practiceSessionItemsSchema, {
    selectedItems: formData.get('selectedItems'),
  });
  if (!itemsResult.success) {
    return data({ errors: itemsResult.errors }, { status: 400 });
  }
  const { selectedItems } = itemsResult.data;
  const scheduledDate = (formData.get('scheduledDate') as string | null) || '';
  const scheduledTime = (formData.get('scheduledTime') as string | null) || '';
  const scheduledAt =
    scheduledDate && scheduledTime ? helsinkiWallClockToUtc(scheduledDate, scheduledTime) : null;

  try {
    const session = await updatePracticeSession({
      id: params.id!,
      name: name || undefined,
      description: description || undefined,
      sessionLength,
      scheduledAt,
      selectedItems,
    });

    return redirect(`/practise-sessions/${session.slug}`);
  } catch (error) {
    if (error instanceof UnknownExerciseError) {
      return data({ errors: { selectedItems: UNKNOWN_EXERCISE_MESSAGE } }, { status: 400 });
    }
    throw error;
  }
}

export async function loader({ params }: LoaderFunctionArgs) {
  const [session, { sections, categoryNames }] = await Promise.all([
    fetchPracticeSessionById(params.id!, getDefaultLocale()),
    fetchSectionsForPractiseSession(getDefaultLocale()),
  ]);

  if (!session) {
    throw new Response('Practice session not found', { status: 404 });
  }

  return { session, sections, categoryNames };
}

export default function EditPractiseSession() {
  const { session, sections, categoryNames } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <EditPractiseSessionPage
      session={session}
      sections={sections}
      categoryNames={categoryNames}
      serverErrors={actionData && 'errors' in actionData ? actionData.errors : undefined}
    />
  );
}
