import { getCollection } from 'astro:content';

export async function getPosts() {
	const posts = await getCollection('blog');
	return posts.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}
