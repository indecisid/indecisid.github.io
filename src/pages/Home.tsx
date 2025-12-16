import { Github, Linkedin, Mail, Twitter, ExternalLink } from "lucide-react";

const socialLinks = [
  {
    label: "GitHub",
    url: "https://github.com",
    icon: Github,
  },
  {
    label: "LinkedIn",
    url: "https://linkedin.com",
    icon: Linkedin,
  },
  {
    label: "Twitter",
    url: "https://twitter.com",
    icon: Twitter,
  },
  {
    label: "Email",
    url: "mailto:your-email@example.com",
    icon: Mail,
  },
];

export default function Home() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <section className="py-20 md:py-32 flex justify-between">
        <div className="space-y-6">
          <h1 className="text-4xl md:text-6xl font-bold leading-tight">
            Hi, I'm Sid
          </h1>
          <p className="text-lg md:text-xl max-w-2xl leading-relaxed">
            I'm a passionate developer and designer building beautiful,
            functional digital experiences. With expertise in full-stack
            development, I love turning ideas into reality through clean code
            and thoughtful design.
          </p>
          <p className="text-lg max-w-2xl">
            Currently exploring the intersection of design and technology.
            Always learning, always building.
          </p>
        </div>
        <img src="pfp.jpg" alt="" className="aspect-square w-80 rounded-lg"/>
      </section>

      {/* Social Links */}
      <section className="py-12 border-t">
        <h2 className="text-sm font-semibold uppercase tracking-wide mb-6">
          Connect With Me
        </h2>
        <div className="flex flex-wrap gap-4">
          {socialLinks.map((social) => {
            const Icon = social.icon;
            return (
              <a
                key={social.label}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 border rounded-lg hover:opacity-70 transition-opacity"
              >
                <Icon size={18} />
                <span>{social.label}</span>
                <ExternalLink size={14} className="opacity-50" />
              </a>
            );
          })}
        </div>
      </section>

      {/* Quick Stats */}
      <section className="py-16 border-t">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-3xl md:text-4xl font-bold mb-2">5+</h3>
            <p>Years of Experience</p>
          </div>
          <div>
            <h3 className="text-3xl md:text-4xl font-bold mb-2">20+</h3>
            <p>Projects Completed</p>
          </div>
          <div>
            <h3 className="text-3xl md:text-4xl font-bold mb-2">15+</h3>
            <p>Clients Worked With</p>
          </div>
        </div>
      </section>
    </div>
  );
}
