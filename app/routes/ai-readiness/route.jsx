import { data, useLoaderData } from 'react-router';
import { getSite } from '~/lib/cms.server';
import { buildMeta, siteFromMatches } from '~/lib/seo';
import { Quiz } from './quiz';

export async function loader({ context }) {
  const site = await getSite(context.cloudflare.env);
  return data({ quiz: site.quiz, aiSolutions: site.aiSolutions });
}

export const meta = ({ data: loaderData, matches }) =>
  buildMeta({
    site: siteFromMatches(matches),
    title: loaderData?.quiz?.title || 'AI readiness check',
    description: loaderData?.quiz?.intro,
    path: '/ai-readiness',
  });

export default function AiReadiness() {
  const { quiz, aiSolutions } = useLoaderData();
  return <Quiz quiz={quiz} aiSolutions={aiSolutions} />;
}
