import {
  data,
  redirect,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import { useActionData, useLoaderData } from 'react-router';
import EditSectionPage from '~/pages/EditSectionPage';
import { sectionLinksSchema } from '~/schemas/sectionLinks';
import {
  fetchSectionLinksEditor,
  saveSectionLinks,
  UNKNOWN_CATEGORY_MESSAGE,
  UnknownCategoryError,
} from '~/services/sections.server';
import { getDefaultLocale } from '~/utils/locale.server';
import { parseData } from '~/utils/validation';

export const meta: MetaFunction<typeof loader> = ({ data: loaderData }) => {
  if (!loaderData?.section) {
    return [{ title: 'Section Not Found - Harkkapankki' }];
  }
  return [{ title: `Edit ${loaderData.section.name} - Harkkapankki` }];
};

export async function loader({ params }: LoaderFunctionArgs) {
  const editor = await fetchSectionLinksEditor(params.slug!, getDefaultLocale());
  if (!editor) {
    throw new Response('Section not found', { status: 404 });
  }
  return editor;
}

export async function action({ request, params }: ActionFunctionArgs) {
  const editor = await fetchSectionLinksEditor(params.slug!, getDefaultLocale());
  if (!editor) {
    throw new Response('Section not found', { status: 404 });
  }

  const formData = await request.formData();
  const result = parseData(sectionLinksSchema, { categoryIds: formData.getAll('categoryIds') });
  if (!result.success) {
    return data({ errors: result.errors }, { status: 400 });
  }

  try {
    await saveSectionLinks(editor.section.id, result.data.categoryIds);
  } catch (error) {
    if (error instanceof UnknownCategoryError) {
      return data({ errors: { categoryIds: UNKNOWN_CATEGORY_MESSAGE } }, { status: 400 });
    }
    throw error;
  }

  return redirect('/sections');
}

export default function EditSectionRoute() {
  const { section, tree, linkedIds } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <EditSectionPage
      key={section.id}
      section={section}
      tree={tree}
      linkedIds={linkedIds}
      serverErrors={actionData?.errors}
    />
  );
}
