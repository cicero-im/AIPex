import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnboardingScreen } from "./onboarding-screen.js";

describe("OnboardingScreen", () => {
  let onComplete: () => void;
  let onTryVoice: () => void;

  beforeEach(() => {
    vi.resetAllMocks();
    onComplete = vi.fn() as unknown as () => void;
    onTryVoice = vi.fn() as unknown as () => void;
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("should render the first step on mount", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    expect(screen.getByText("Welcome to AIPex")).toBeDefined();
    expect(screen.getByText(/browser helper/)).toBeDefined();
  });

  it("should navigate to next step on Next click", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    fireEvent.click(screen.getByText("Next"));

    expect(screen.getByText("Talk to me")).toBeDefined();
  });

  it("should navigate back on Back click", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    // Go forward
    fireEvent.click(screen.getByText("Next"));
    expect(screen.getByText("Talk to me")).toBeDefined();

    // Go back
    fireEvent.click(screen.getByText("Back"));
    expect(screen.getByText("Welcome to AIPex")).toBeDefined();
  });

  it("should disable Back button on first step", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    const backButton = screen.getByText("Back").closest("button");
    expect(backButton?.disabled).toBe(true);
  });

  it("should call onComplete when Skip is clicked", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    fireEvent.click(screen.getByText("Skip"));

    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("should call onComplete on last step when Get Started is clicked", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    // Navigate to the last step
    const steps = screen.getAllByRole("tab");
    fireEvent.click(steps[steps.length - 1]!);

    fireEvent.click(screen.getByText("Get Started"));

    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("should show progress dots for all steps", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    const dots = screen.getAllByRole("tab");
    expect(dots.length).toBe(5);
  });

  it("should navigate directly to a step when clicking a progress dot", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    const dots = screen.getAllByRole("tab");
    fireEvent.click(dots[2]!);

    expect(screen.getByText("I can help with forms")).toBeDefined();
  });

  it("should show Try the microphone action on voice step", () => {
    render(
      <OnboardingScreen onComplete={onComplete} onTryVoice={onTryVoice} />,
    );

    // Navigate to voice step
    fireEvent.click(screen.getByText("Next"));

    expect(screen.getByText("Try the microphone")).toBeDefined();
    expect(screen.getByText("I'll type instead")).toBeDefined();
  });

  it("should call onTryVoice when Try the microphone is clicked", () => {
    render(
      <OnboardingScreen onComplete={onComplete} onTryVoice={onTryVoice} />,
    );

    fireEvent.click(screen.getByText("Next"));
    fireEvent.click(screen.getByText("Try the microphone"));

    expect(onTryVoice).toHaveBeenCalledTimes(1);
  });

  it("should have accessible labels", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    expect(screen.getByRole("dialog")).toBeDefined();
    expect(screen.getByLabelText("Skip onboarding")).toBeDefined();
    expect(screen.getByLabelText("Onboarding progress")).toBeDefined();
  });

  it("should show Get Started text on the last step", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    const dots = screen.getAllByRole("tab");
    fireEvent.click(dots[dots.length - 1]!);

    expect(screen.getByText("Get Started")).toBeDefined();
  });

  it("should show all onboarding content as user advances", () => {
    render(<OnboardingScreen onComplete={onComplete} />);

    expect(screen.getByText("Welcome to AIPex")).toBeDefined();

    fireEvent.click(screen.getByText("Next"));
    expect(screen.getByText("Talk to me")).toBeDefined();

    fireEvent.click(screen.getByText("I'll type instead"));
    expect(screen.getByText("I can help with forms")).toBeDefined();

    fireEvent.click(screen.getByText("Next"));
    expect(screen.getByText("Just ask for help")).toBeDefined();

    fireEvent.click(screen.getByText("Next"));
    expect(screen.getAllByText("You're all set!").length).toBeGreaterThan(0);
  });
});
