"use client";

import { motion } from "framer-motion";
import { ArrowDown, Download } from "lucide-react";
import Image from "next/image";
import { FaFacebookF, FaInstagram, FaWhatsapp, FaLinkedinIn, FaGithub } from "react-icons/fa";

export default function HeroSection() {
  return (
    <section
      id="home"
      className="relative flex min-h-screen items-center overflow-hidden bg-dark"
    >
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center gap-12 px-6 pt-24 md:flex-row md:justify-between md:pt-0">
        {/* Left Section */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="max-w-xl text-center md:text-left"
        >

          <h1 className="mb-4 text-4xl font-bold leading-tight text-cream md:text-6xl">
            I am{" "}
            <span className="gradient-text">Farros</span> Rifantiarno Ramadhani
          </h1>
          <p className="mb-8 text-base leading-relaxed text-muted md:text-lg">
            Informatics Engineering student, building impactful solutions across{" "}
            <span className="font-medium text-cream/90 underline decoration-sage/40 underline-offset-4">
              Full Stack Development
            </span>
            {" "}with a growing passion for{" "}
            <span className="font-medium text-cream/90 underline decoration-sage/40 underline-offset-4">
              Data Science
            </span>
            .
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap justify-center gap-4 md:justify-start">
            <a
              href="#projects"
              className="group flex items-center gap-2 rounded-full bg-sage px-7 py-3 text-sm font-semibold text-dark transition-all duration-300 hover:bg-sage-light hover:shadow-lg hover:shadow-sage/20"
            >
              View Projects
              <ArrowDown
                size={16}
                className="transition-transform group-hover:translate-y-0.5"
              />
            </a>
            <a
              href="https://drive.google.com/file/d/1wgg5T-YQzEpEkPyMYa4hEJ_KeCkFCJPY/view?usp=sharing" target="_blank"
              className="flex items-center gap-2 rounded-full border border-sage/30 px-7 py-3 text-sm font-semibold text-sage transition-all duration-300 hover:bg-sage/10"
            >
              <Download size={16} />
              Download CV
            </a>
          </div>

          {/* Mobile Social Links */}
          <div className="mt-8 flex justify-center gap-4 lg:hidden">
            {[
              { icon: FaFacebookF, href: "https://web.facebook.com/farros.rifantiarno", name: "Facebook" },
              { icon: FaInstagram, href: "https://www.instagram.com/frrosrift_", name: "Instagram" },
              { icon: FaGithub, href: "https://github.com/Elnathz", name: "GitHub" },
              { icon: FaLinkedinIn, href: "https://www.linkedin.com/in/farros-rifantiarno-ramadhani-50840a2a9/", name: "LinkedIn" },
            ].map((social, i) => (
              <a
                key={i}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.name}
              className="group relative flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-dark-card border border-dark-border text-cream/70 transition-all hover:-translate-y-1 hover:border-sage hover:bg-sage/10 hover:text-sage hover:shadow-lg hover:shadow-sage/10"
              >
                <social.icon size={18} className="transition-transform group-hover:scale-110" />
              </a>
            ))}
          </div>
        </motion.div>

        {/* Right Section - Profile Image */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          className="group relative mt-16 flex h-full items-center justify-center md:mt-0 md:translate-x-12 lg:translate-x-24"
        >
          {/* One controlled atmospheric accent behind the image */}
          <div className="absolute left-1/2 top-1/2 z-0 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sage/15 blur-[120px] transition-transform duration-700 group-hover:scale-110 md:h-[520px] md:w-[520px] lg:h-[600px] lg:w-[600px]" />
          
          <div className="relative z-10 h-[320px] w-[min(320px,90vw)] sm:h-[400px] sm:w-[400px] md:h-[min(700px,calc(100svh-5rem))] md:w-[min(600px,48vw)] lg:h-[min(800px,calc(100svh-4rem))] lg:w-[min(700px,46vw)]">
            <Image 
              src="/heros.png" 
              alt="Farros Rifantiarno Ramadhani"
              fill
              priority
              className="object-contain drop-shadow-[-10px_10px_30px_rgba(20,20,20,0.8)] transition-all duration-700 ease-in-out group-hover:-translate-y-4 group-hover:scale-105 group-hover:drop-shadow-[-10px_20px_40px_rgba(20,20,20,0.85)]"
              sizes="(max-width: 768px) 400px, (max-width: 1024px) 600px, 700px"
            />
          </div>
        </motion.div>
      </div>

      {/* Social Links on Bottom Right */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
        className="absolute bottom-10 right-10 z-20 hidden items-center gap-6 lg:flex"
      >
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold tracking-wider text-cream">Find Me On</span>
          <div className="h-px w-12 bg-sage/30"></div>
        </div>
        
        <div className="flex items-center gap-3">
          {[
            { icon: FaFacebookF, href: "https://web.facebook.com/farros.rifantiarno", name: "Facebook" },
            { icon: FaInstagram, href: "https://www.instagram.com/frrosrift_", name: "Instagram" },
            { icon: FaGithub, href: "https://github.com/Elnathz", name: "GitHub" },
            { icon: FaLinkedinIn, href: "https://www.linkedin.com/in/farros-rifantiarno-ramadhani-50840a2a9/", name: "LinkedIn" },
          ].map((social, i) => (
            <a
              key={i}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={social.name}
              className="group relative flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-dark-card border border-dark-border text-cream/70 transition-all duration-300 hover:-translate-y-1 hover:border-sage hover:bg-sage/10 hover:text-sage hover:shadow-lg hover:shadow-sage/10"
            >
              <social.icon size={18} className="transition-transform duration-300 group-hover:scale-110" />
            </a>
          ))}
        </div>
      </motion.div>

    </section>
  );
}
