import React from 'react';
import { FaGithub, FaTwitter, FaLinkedin, FaDiscord } from 'react-icons/fa';

const Footer = () => {
  const footerSections = [
    {
      title: "Explore",
      links: [
        { name: "Home", href: "#" },
        { name: "Questions", href: "#questions" },
        { name: "Articles", href: "#articles" },
        { name: "Tutorials", href: "#tutorials" }
      ]
    },
    {
      title: "Support",
      links: [
        { name: "FAQs", href: "#faq" },
        { name: "Help Center", href: "#help" },
        { name: "Contact Us", href: "#contact" },
        { name: "Report Bug", href: "#bug" }
      ]
    },
    {
      title: "Company",
      links: [
        { name: "About Us", href: "#about" },
        { name: "Careers", href: "#careers" },
        { name: "Blog", href: "#blog" },
        { name: "Press", href: "#press" }
      ]
    }
  ];

  const socialLinks = [
    { icon: <FaGithub className="h-5 w-5" />, name: "GitHub", href: "#" },
    { icon: <FaTwitter className="h-5 w-5" />, name: "Twitter", href: "#" },
    { icon: <FaLinkedin className="h-5 w-5" />, name: "LinkedIn", href: "#" },
    { icon: <FaDiscord className="h-5 w-5" />, name: "Discord", href: "#" }
  ];

  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8">
        <div className="xl:grid xl:grid-cols-3 xl:gap-8">
          {/* Brand and description */}
          <div className="space-y-6 xl:col-span-1">
            <div className="flex items-center">
              <span className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-blue-400 bg-clip-text text-transparent">
                DEV@Deakin
              </span>
            </div>
            <p className="text-gray-400 text-base">
              Empowering developers with knowledge, tutorials, and community support to build amazing applications.
            </p>
            <div className="flex space-x-6">
              {socialLinks.map((item, index) => (
                <a
                  key={index}
                  href={item.href}
                  className="text-gray-400 hover:text-white transition-colors"
                  aria-label={item.name}
                >
                  {item.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Footer links */}
          <div className="mt-12 grid grid-cols-2 gap-8 xl:mt-0 xl:col-span-2">
            <div className="md:grid md:grid-cols-3 md:gap-8">
              {footerSections.map((section) => (
                <div key={section.title} className="mt-12 md:mt-0">
                  <h3 className="text-sm font-semibold text-gray-200 tracking-wider uppercase">
                    {section.title}
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {section.links.map((link) => (
                      <li key={link.name}>
                        <a
                          href={link.href}
                          className="text-base text-gray-400 hover:text-white transition-colors"
                        >
                          {link.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Copyright and legal */}
        <div className="mt-12 border-t border-gray-800 pt-8">
          <div className="md:flex md:items-center md:justify-between">
            <p className="text-base text-gray-400">
              &copy; {new Date().getFullYear()} DEV@Deakin. All rights reserved.
            </p>
            <div className="mt-4 flex space-x-6 md:mt-0">
              <a href="#" className="text-gray-400 hover:text-gray-300 text-sm">
                Privacy Policy
              </a>
              <a href="#" className="text-gray-400 hover:text-gray-300 text-sm">
                Terms of Service
              </a>
              <a href="#" className="text-gray-400 hover:text-gray-300 text-sm">
                Cookie Policy
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;