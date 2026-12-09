import {
  data,
  redirect,
  type ActionFunctionArgs,
  type MetaFunction,
  type LoaderFunctionArgs,
} from 'react-router';
import { useActionData, useLoaderData } from 'react-router';
import PractiseSessionForm from '~/pages/PractiseSessionForm';
import { fetchSectionsForPractiseSession } from '~/services/sections.server';
import { createPracticeSession } from '~/services/practiceSessions.server';
import { fetchSeasonById } from '~/services/seasons.server';
import { UNKNOWN_EXERCISE_MESSAGE, UnknownExerciseError } from '~/services/sessionItems.server';
import { practiceSessionItemsSchema } from '~/schemas/practiceSession';
import { getDefaultLocale } from '~/utils/locale.server';
import { helsinkiWallClockToUtc } from '~/utils/timezone';
import { parseData } from '~/utils/validation';

export const meta: MetaFunction = () => {
  return [{ title: 'Design Practice Session - Harkkapankki' }];
};

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const seasonId = url.searchParams.get('seasonId');

  const [{ sections, categoryNames }, season] = await Promise.all([
    fetchSectionsForPractiseSession(getDefaultLocale()),
    seasonId ? fetchSeasonById(seasonId) : Promise.resolve(null),
  ]);

  return { sections, categoryNames, season };
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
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
  const seasonId = (formData.get('seasonId') as string | null) || null;
  const scheduledDate = (formData.get('scheduledDate') as string | null) || '';
  const scheduledTime = (formData.get('scheduledTime') as string | null) || '';

  const scheduledAt =
    scheduledDate && scheduledTime ? helsinkiWallClockToUtc(scheduledDate, scheduledTime) : null;

  try {
    const session = await createPracticeSession({
      name: name || undefined,
      description: description || undefined,
      sessionLength,
      seasonId,
      scheduledAt,
      selectedItems,
    });

    if (seasonId) {
      const season = await fetchSeasonById(seasonId);
      if (season) {
        return redirect(`/seasons/${season.slug}`);
      }
    }

    return redirect(`/practise-sessions/${session.slug}`);
  } catch (error) {
    if (error instanceof UnknownExerciseError) {
      return data({ errors: { selectedItems: UNKNOWN_EXERCISE_MESSAGE } }, { status: 400 });
    }
    throw error;
  }
}

export default function NewPractiseSession() {
  const { sections, categoryNames, season } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <PractiseSessionForm
      sections={sections}
      categoryNames={categoryNames}
      serverErrors={actionData?.errors}
      seasonBadge={season ? { slug: season.slug, name: season.name } : undefined}
      hiddenSeasonId={season?.id}
    />
  );
}
