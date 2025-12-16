import { ArrowRight } from "lucide-react";

interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  tags: string[];
}

const blogPosts: BlogPost[] = [
  {
    id: "1",
    title: "Building Scalable Web Applications with React",
    excerpt:
      "Learn best practices for scaling React applications, managing state efficiently, and optimizing performance.",
    date: "2024-01-15",
    readTime: "8 min read",
    tags: ["React", "Performance", "Best Practices"],
  },
  {
    id: "2",
    title: "The Future of Web Development",
    excerpt:
      "Exploring emerging technologies and trends that are shaping the future of web development.",
    date: "2023-12-20",
    readTime: "6 min read",
    tags: ["Trends", "Technology", "Future"],
  },
  {
    id: "3",
    title: "Mastering TypeScript",
    excerpt:
      "A comprehensive guide to mastering TypeScript for building type-safe and maintainable applications.",
    date: "2023-11-10",
    readTime: "10 min read",
    tags: ["TypeScript", "JavaScript", "Tutorial"],
  },
];

export default function Writings() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <div className="space-y-8 mb-12">
        <h1 className="text-4xl md:text-5xl font-bold">Writings & Blog</h1>
        <p className="text-lg max-w-2xl">
          Thoughts on web development, design, and technology.
          {blogPosts.length === 0 && " More posts coming soon!"}
        </p>
      </div>

      {blogPosts.length > 0 ? (
        <div className="space-y-8">
          {blogPosts.map((post) => (
            <article
              key={post.id}
              className="border-b pb-8 last:border-b-0 hover:opacity-75 transition-opacity cursor-pointer group"
            >
              <div className="flex justify-between items-start gap-4 mb-3">
                <h2 className="text-2xl font-bold group-hover:opacity-70 transition-opacity">
                  {post.title}
                </h2>
                <ArrowRight
                  className="opacity-50 group-hover:opacity-100 transition-opacity shrink-0 mt-1"
                  size={20}
                />
              </div>
              <p className="mb-4 leading-relaxed opacity-90">{post.excerpt}</p>
              <div className="flex flex-wrap items-center gap-4 text-sm opacity-60">
                <span>
                  {new Date(post.date).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
                <span>•</span>
                <span>{post.readTime}</span>
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 text-xs border rounded-full opacity-70"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="border rounded-lg p-12 text-center">
          <h3 className="text-xl font-semibold mb-2">No posts yet</h3>
          <p className="opacity-80">
            Check back soon for new content on web development and technology.
          </p>
        </div>
      )}
    </div>
  );
}
