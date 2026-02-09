/**
 * First-time onboarding overlay for simulation environments.
 * Shows once per environment, stored in localStorage.
 */
import { useState, useEffect } from "react";
import { X, Play, Info, GraduationCap, ArrowRight } from "lucide-react";

interface OnboardingStep {
  icon: React.ReactNode;
  title: string;
  description: string;
}

interface SimulationOnboardingProps {
  environmentId: string; // unique key per environment
  environmentName: string;
  steps?: OnboardingStep[];
}

const DEFAULT_STEPS: OnboardingStep[] = [
  {
    icon: <Play className="w-5 h-5" />,
    title: "Start the Simulation",
    description: "Press the Start button to watch AI agents learn in real-time. You can pause and reset at any time.",
  },
  {
    icon: <Info className="w-5 h-5" />,
    title: "Learn How It Works",
    description: "Click \"How This Simulation Works\" to see what each agent does, their strategies, and what the metrics mean.",
  },
  {
    icon: <GraduationCap className="w-5 h-5" />,
    title: "Test Knowledge Transfer",
    description: "After discovering patterns, click \"Transfer Arena\" to see taught agents outperform self-taught ones — proving pattern value.",
  },
];

export default function SimulationOnboarding({
  environmentId,
  environmentName,
  steps = DEFAULT_STEPS,
}: SimulationOnboardingProps) {
  const storageKey = `spiritverse_onboarding_${environmentId}`;
  const [visible, setVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const seen = localStorage.getItem(storageKey);
    if (!seen) {
      // Small delay so the page renders first
      const t = setTimeout(() => setVisible(true), 600);
      return () => clearTimeout(t);
    }
  }, [storageKey]);

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem(storageKey, "true");
  };

  const next = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      dismiss();
    }
  };

  if (!visible) return null;

  const step = steps[currentStep];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "oklch(0.03 0.01 280 / 0.85)" }}>
      <div
        className="relative w-full max-w-md mx-4 rounded-2xl overflow-hidden"
        style={{
          background: "linear-gradient(135deg, oklch(0.12 0.02 280), oklch(0.08 0.015 260))",
          border: "1px solid oklch(0.2 0.03 280)",
          boxShadow: "0 25px 50px oklch(0 0 0 / 0.5)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-2">
          <div>
            <span className="text-[10px] font-mono tracking-wider" style={{ color: "oklch(0.85 0.18 192)" }}>
              WELCOME TO
            </span>
            <h2 className="font-display text-lg font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
              {environmentName}
            </h2>
          </div>
          <button
            onClick={dismiss}
            className="p-1.5 rounded-lg transition-colors hover:bg-white/5"
            style={{ color: "oklch(0.5 0.02 250)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Content */}
        <div className="px-6 py-5">
          <div className="flex items-start gap-4">
            <div
              className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: "oklch(0.85 0.18 192 / 0.12)",
                color: "oklch(0.85 0.18 192)",
                border: "1px solid oklch(0.85 0.18 192 / 0.2)",
              }}
            >
              {step.icon}
            </div>
            <div>
              <h3 className="text-sm font-display font-semibold mb-1" style={{ color: "oklch(0.9 0.005 250)" }}>
                {step.title}
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: "oklch(0.55 0.02 250)" }}>
                {step.description}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 pb-5">
          {/* Step indicators */}
          <div className="flex items-center gap-1.5">
            {steps.map((_, i) => (
              <div
                key={i}
                className="h-1 rounded-full transition-all"
                style={{
                  width: i === currentStep ? 20 : 6,
                  background: i === currentStep ? "oklch(0.85 0.18 192)" : "oklch(0.25 0.02 280)",
                }}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={dismiss}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-white/5"
              style={{ color: "oklch(0.5 0.02 250)" }}
            >
              Skip
            </button>
            <button
              onClick={next}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-display font-medium"
              style={{
                background: "oklch(0.85 0.18 192 / 0.15)",
                color: "oklch(0.85 0.18 192)",
                border: "1px solid oklch(0.85 0.18 192 / 0.3)",
              }}
            >
              {currentStep < steps.length - 1 ? (
                <>Next <ArrowRight className="w-3 h-3" /></>
              ) : (
                "Get Started"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
