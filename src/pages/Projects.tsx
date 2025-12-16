import { ExternalLink, Github } from "lucide-react";

interface Project {
  id: string;
  title: string;
  description: string;
  longDescription: string;
  tags: string[];
  github?: string;
  live?: string;
  image?: string;
}

const projects: Project[] = [
  {
    id: "1",
    title: "E-Commerce Platform",
    description: "Full-stack e-commerce solution with payment integration",
    longDescription:
      "A modern e-commerce platform built with React, Node.js, and PostgreSQL. Features include product catalog, shopping cart, secure payment processing, and admin dashboard.",
    tags: ["React", "Node.js", "PostgreSQL", "Stripe"],
    github: "https://github.com",
    live: "https://example.com",
  },
  {
    id: "2",
    title: "Task Management App",
    description: "Collaborative task management tool with real-time updates",
    longDescription:
      "A collaborative task management application with real-time synchronization, team collaboration features, and comprehensive analytics.",
    tags: ["React", "Firebase", "Tailwind CSS"],
    github: "https://github.com",
    live: "https://example.com",
  },
  {
    id: "3",
    title: "Portfolio Generator",
    description: "AI-powered portfolio website generator",
    longDescription:
      "A web application that generates professional portfolio websites automatically using AI. Users can customize templates and deploy with one click.",
    tags: ["Next.js", "OpenAI", "Vercel", "TypeScript"],
    github: "https://github.com",
    live: "https://example.com",
  },
  {
    id: "4",
    title: "Analytics Dashboard",
    description: "Real-time analytics and monitoring dashboard",
    longDescription:
      "A comprehensive analytics dashboard with real-time data visualization, custom reports, and advanced filtering capabilities.",
    tags: ["React", "D3.js", "Express", "MongoDB"],
    github: "https://github.com",
    live: "https://example.com",
  },
  {
    id: "5",
    title: "Music Streaming App",
    description: "Full-featured music streaming application",
    longDescription:
      "A music streaming platform with playlist management, search functionality, user authentication, and smooth playback experience.",
    tags: ["React Native", "Node.js", "AWS", "PostgreSQL"],
    github: "https://github.com",
    live: "https://example.com",
  },
  {
    id: "6",
    title: "Design System",
    description: "Comprehensive UI component library and design system",
    longDescription:
      "A fully documented design system with reusable components, design tokens, and comprehensive documentation for internal and external teams.",
    tags: ["React", "Storybook", "TypeScript", "Figma"],
    github: "https://github.com",
    live: "https://example.com",
  },
];

export default function Projects() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <div className="space-y-8 mb-12">
        <h1 className="text-4xl md:text-5xl font-bold">My Projects</h1>
        <p className="text-lg max-w-2xl">
          A selection of projects I've built and shipped. Each one represents
          lessons learned and skills developed.
        </p>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {projects.map((project) => (
          <div
            key={project.id}
            className="border rounded-lg p-6 hover:shadow-lg transition-shadow duration-300"
          >
            {/* Header */}
            <div className="mb-4">
              <h3 className="text-xl font-bold mb-2">{project.title}</h3>
              <p>{project.description}</p>
            </div>

            {/* Long Description */}
            <p className="text-sm mb-6 leading-relaxed opacity-90">
              {project.longDescription}
            </p>

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mb-6">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 text-xs border rounded-full font-medium opacity-70"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Links */}
            <div className="flex gap-3 pt-4 border-t">
              {project.github && (
                <a
                  href={project.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:opacity-70 transition-opacity"
                >
                  <Github size={18} />
                  <span className="text-sm">Code</span>
                </a>
              )}
              {project.live && (
                <a
                  href={project.live}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:opacity-70 transition-opacity"
                >
                  <ExternalLink size={18} />
                  <span className="text-sm">Live</span>
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
