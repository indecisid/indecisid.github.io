import { Github, Linkedin, Mail, Twitter } from "lucide-react";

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

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Social Links */}
        <div className="flex justify-center gap-6 mb-8">
          {socialLinks.map((social) => {
            const Icon = social.icon;
            return (
              <a
                key={social.label}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-70 transition-opacity"
                aria-label={social.label}
              >
                <Icon size={24} />
              </a>
            );
          })}
        </div>

        {/* Copyright */}
        <div className="text-center text-sm border-t pt-8">
          <p>© {currentYear} Sid. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
