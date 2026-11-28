import { useState } from 'react';
import Navbar from '../components/Navbar.jsx';
import HeroSection from '../components/HeroSection.jsx';
import TrustStats from '../components/TrustStats.jsx';
import HowItWorksSection from '../components/HowItWorksSection.jsx';
import FeaturesSection from '../components/FeaturesSection.jsx';
import BenefitsSection from '../components/BenefitsSection.jsx';
import VerifyCtaSection from '../components/VerifyCtaSection.jsx';
import Footer from '../components/Footer.jsx';
import ActionModal from '../components/ActionModal.jsx';

export default function HomePage({
  health,
  healthError,
  healthLoading,
  onRecheckHealth,
  onEnterStudentDashboard,
}) {
  const [modalMode, setModalMode] = useState(null);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar onOpenModal={setModalMode} />
      <main>
        <HeroSection onOpenModal={setModalMode} />
        <TrustStats />
        <HowItWorksSection />
        <FeaturesSection />
        <BenefitsSection
          onOpenModal={setModalMode}
          onEnterStudentDashboard={onEnterStudentDashboard}
        />
        <VerifyCtaSection
          health={health}
          healthError={healthError}
          healthLoading={healthLoading}
          onRecheckHealth={onRecheckHealth}
        />
      </main>
      <Footer onOpenModal={setModalMode} />
      <ActionModal
        mode={modalMode}
        onClose={() => setModalMode(null)}
        onEnterStudentDashboard={onEnterStudentDashboard}
      />
    </div>
  );
}
