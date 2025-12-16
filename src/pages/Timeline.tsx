interface TimelineItem {
  year: string;
  title: string;
  description: string;
  tags?: string[];
}

const timelineData: TimelineItem[] = [
  {
    year: "2024",
    title: "Senior Developer",
    description:
      "Led development of multiple high-impact projects, mentored junior developers, and drove architectural decisions.",
    tags: ["Leadership", "Architecture", "Team Management"],
  },
  {
    year: "2023",
    title: "Full Stack Developer",
    description:
      "Developed and maintained scalable web applications. Focused on performance optimization and user experience.",
    tags: ["React", "Node.js", "TypeScript"],
  },
  {
    year: "2022",
    title: "Mid-level Developer",
    description:
      "Expanded technical skills across the full stack. Contributed to product features and infrastructure improvements.",
    tags: ["JavaScript", "React", "Backend Development"],
  },
  {
    year: "2021",
    title: "Junior Developer",
    description:
      "Started my professional journey learning best practices and building foundational skills in web development.",
    tags: ["Learning", "Web Development", "Fundamentals"],
  },
];

export default function Timeline() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <div className="space-y-8 mb-12">
        <h1 className="text-4xl md:text-5xl font-bold">My Journey</h1>
        <p className="text-lg max-w-2xl">
          A timeline of my professional growth and experiences over the years.
        </p>
      </div>

      {/* Timeline */}
      <div className="space-y-12">
        {timelineData.map((item, index) => (
          <div key={index} className="flex gap-6">
            {/* Timeline Dot and Line */}
            <div className="flex flex-col items-center">
              <div className="w-4 h-4 rounded-full mt-2 border border-current"></div>
              {index !== timelineData.length - 1 && (
                <div
                  className="w-1 flex-1 my-2 border-l"
                  style={{ minHeight: "120px" }}
                ></div>
              )}
            </div>

            {/* Content */}
            <div className="pb-8">
              <div className="mb-2">
                <span className="text-sm font-semibold uppercase tracking-wide opacity-60">
                  {item.year}
                </span>
              </div>
              <h3 className="text-2xl font-bold mb-2">{item.title}</h3>
              <p className="mb-4 max-w-2xl">{item.description}</p>
              {item.tags && (
                <div className="flex flex-wrap gap-2">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 text-sm border rounded-full opacity-70"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
