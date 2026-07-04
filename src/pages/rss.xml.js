import { getCollection } from 'astro:content';
import rss from '@astrojs/rss';

import { constructPageTitle } from '_/utils/misc';

export async function GET(context) {
  const blog = (await getCollection('blog')).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );

  return rss({
    title: constructPageTitle('Blog'),
    description:
      'Notes on building software, making pictures, and the places the two overlap. Written slowly, published occasionally.',
    site: context.site,
    items: blog.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description,
      link: `/posts/${post.id}`,
    })),
  });
}
