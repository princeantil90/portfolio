import { data, useLoaderData } from 'react-router';
import { getSite } from '~/lib/cms.server';
import { buildMeta, serializeJsonLd, simplePageSchema, siteFromMatches } from '~/lib/seo';
import { Quiz } from './quiz';

export async function loader({ context }) {
  const site = await getSite(context.cloudflare.env);
  const name = site.quiz?.title || 'AI readiness check';
  return data({
    quiz: site.quiz,
    aiSolutions: site.aiSolutions,
    jsonLd: simplePageSchema(site, { name, description: site.quiz?.intro, path: '/ai-readiness' }),
  });
}

export const meta = ({ data: loaderData, matches }) =>
  buildMeta({
    site: siteFromMatches(matches),
    title: loaderData?.quiz?.title || 'AI readiness check',
    description: loaderData?.quiz?.intro,
    path: '/ai-readiness',
  });

export default function AiReadiness() {
  const { quiz, aiSolutions, jsonLd } = useLoaderData();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <Quiz quiz={quiz} aiSolutions={aiSolutions} />
    </>
  );
}
