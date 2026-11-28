import { AnimatePresence, motion } from 'framer-motion';
import { LayoutShell } from './components/LayoutShell';
import { NexusProvider, useNexus } from './context/NexusContext';
import { CertificatesView } from './views/CertificatesView';
import { DashboardView } from './views/DashboardView';
import { InterviewView } from './views/InterviewView';
import { JobsView } from './views/JobsView';
import { LearningView } from './views/LearningView';
import { LoginView } from './views/LoginView';
import { NotesView } from './views/NotesView';
import { ProjectsView } from './views/ProjectsView';
import { ResourcesView } from './views/ResourcesView';
import { ResumesView } from './views/ResumesView';
import { SettingsView } from './views/SettingsView';
import { SkillsView } from './views/SkillsView';
import { SnippetsView } from './views/SnippetsView';
import { TimelineView } from './views/TimelineView';
import { VaultView } from './views/VaultView';

function SectionRouter() {
  const { user, authReady, activeSection, loadingProfile } = useNexus();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090b] text-zinc-400 text-sm">
        Connecting to NEXUS...
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  if (loadingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090b] text-zinc-400 text-sm">
        Loading workspace...
      </div>
    );
  }

  const views = {
    dashboard: <DashboardView />,
    projects: <ProjectsView />,
    certificates: <CertificatesView />,
    resumes: <ResumesView />,
    skills: <SkillsView />,
    resources: <ResourcesView />,
    notes: <NotesView />,
    snippets: <SnippetsView />,
    learning: <LearningView />,
    jobs: <JobsView />,
    interview: <InterviewView />,
    vault: <VaultView />,
    timeline: <TimelineView />,
    settings: <SettingsView />,
  };

  return (
    <LayoutShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
        >
          {views[activeSection]}
        </motion.div>
      </AnimatePresence>
    </LayoutShell>
  );
}

export default function App() {
  return (
    <NexusProvider>
      <SectionRouter />
    </NexusProvider>
  );
}
