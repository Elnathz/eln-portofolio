import HeroSection from "@/components/HeroSection";
import ProjectsSection from "@/components/ProjectsSection";
import ExperienceSection from "@/components/ExperienceSection";
import SkillsSection from "@/components/SkillsSection";
import ToolsSection from "@/components/ToolsSection";
import StatsSection from "@/components/StatsSection";
import EducationSection from "@/components/EducationSection";

export default function Home() {
  return (
    <>
      <HeroSection />
      <StatsSection />
      <EducationSection />
      <ToolsSection />
      <SkillsSection />
      <ProjectsSection />
      <ExperienceSection />
    </>
  );
}
