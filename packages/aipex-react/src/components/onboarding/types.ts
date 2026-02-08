export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  illustration: "wave" | "microphone" | "form" | "chat" | "done";
  action?: OnboardingAction;
}

export interface OnboardingAction {
  type: "try-voice" | "try-chat" | "setup-api-key";
  label: string;
  skipLabel?: string;
}

export interface OnboardingState {
  completed: boolean;
  currentStep: number;
}
