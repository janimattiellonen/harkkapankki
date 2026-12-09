import type { MetaFunction } from 'react-router';
import { useLoaderData } from 'react-router';
import SectionsList from '~/pages/SectionsList';
import { fetchSectionLinksSummaries } from '~/services/sections.server';
import { getDefaultLocale } from '~/utils/locale.server';

export const meta: MetaFunction = () => {
  return [{ title: 'Sections - Harkkapankki' }];
};

export async function loader() {
  const sections = await fetchSectionLinksSummaries(getDefaultLocale());
  return { sections };
}

export default function SectionsIndex() {
  const { sections } = useLoaderData<typeof loader>();
  return <SectionsList sections={sections} />;
}
