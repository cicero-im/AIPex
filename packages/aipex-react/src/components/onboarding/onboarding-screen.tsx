import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import type React from "react";
import { useCallback, useState } from "react";
import { Button } from "../ui/button.js";
import { illustrations } from "./illustrations.js";
import type { OnboardingStep } from "./types.js";

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: "welcome",
    title: "Welcome to AIPex",
    description:
      "I'm your browser helper. I can help you fill out forms, find information, and do tasks on the web.",
    illustration: "wave",
  },
  {
    id: "voice",
    title: "Talk to me",
    description:
      "You can type in the box below, or press the microphone button to talk to me. I understand what you say and can talk back to you.",
    illustration: "microphone",
    action: {
      type: "try-voice",
      label: "Try the microphone",
      skipLabel: "I'll type instead",
    },
  },
  {
    id: "forms",
    title: "I can help with forms",
    description:
      "When you're on a page with a form (like applying for food stamps), I can read the form and ask you the questions in plain language. I'll fill everything in for you.",
    illustration: "form",
  },
  {
    id: "ask",
    title: "Just ask for help",
    description:
      'Tell me what you need. For example: "Help me fill out this form" or "What does this page say?" I\'ll do my best to help.',
    illustration: "chat",
  },
  {
    id: "done",
    title: "You're all set!",
    description:
      "I'm always here in the side panel. Click the AIPex icon or press Ctrl+M to open me anytime you need help.",
    illustration: "done",
  },
];

export interface OnboardingScreenProps {
  onComplete: () => void;
  onTryVoice?: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  onComplete,
  onTryVoice,
}) => {
  const [currentStep, setCurrentStep] = useState(0);

  const step = ONBOARDING_STEPS[currentStep] as OnboardingStep;
  const isLastStep = currentStep === ONBOARDING_STEPS.length - 1;
  const isFirstStep = currentStep === 0;

  const handleNext = useCallback(() => {
    if (isLastStep) {
      onComplete();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  }, [isLastStep, onComplete]);

  const handleBack = useCallback(() => {
    if (!isFirstStep) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [isFirstStep]);

  const handleSkip = useCallback(() => {
    onComplete();
  }, [onComplete]);

  const handleAction = useCallback(() => {
    if (step.action?.type === "try-voice") {
      onTryVoice?.();
    }
    handleNext();
  }, [step, onTryVoice, handleNext]);

  const Illustration = illustrations[step.illustration];

  return (
    <div
      className="flex flex-col h-full bg-background"
      role="dialog"
      aria-label="Getting started with AIPex"
    >
      {/* Skip button */}
      <div className="flex justify-end p-4">
        <button
          type="button"
          onClick={handleSkip}
          className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"
          aria-label="Skip onboarding"
        >
          Skip
          <XIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
        {/* Illustration */}
        <div className="w-48 h-36 mb-8">
          <Illustration className="w-full h-full" />
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold mb-4">{step.title}</h2>

        {/* Description */}
        <p className="text-base text-muted-foreground max-w-sm leading-relaxed">
          {step.description}
        </p>

        {/* Optional action button */}
        {step.action && (
          <div className="mt-6 space-y-2">
            <Button
              type="button"
              onClick={handleAction}
              className="w-full"
              variant="outline"
            >
              {step.action.label}
            </Button>
            {step.action.skipLabel && (
              <button
                type="button"
                onClick={handleNext}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                {step.action.skipLabel}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="p-6 space-y-4">
        {/* Progress dots */}
        <div
          className="flex justify-center gap-2"
          role="tablist"
          aria-label="Onboarding progress"
        >
          {ONBOARDING_STEPS.map((s, index) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrentStep(index)}
              className={`w-2.5 h-2.5 rounded-full transition-colors ${
                index === currentStep
                  ? "bg-blue-500"
                  : index < currentStep
                    ? "bg-blue-300"
                    : "bg-gray-300"
              }`}
              role="tab"
              aria-selected={index === currentStep}
              aria-label={`Step ${index + 1}: ${s.title}`}
            />
          ))}
        </div>

        {/* Navigation buttons */}
        <div className="flex justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={handleBack}
            disabled={isFirstStep}
            className="gap-1"
          >
            <ChevronLeftIcon className="w-4 h-4" />
            Back
          </Button>

          <Button type="button" onClick={handleNext} className="gap-1">
            {isLastStep ? "Get Started" : "Next"}
            {!isLastStep && <ChevronRightIcon className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
};
