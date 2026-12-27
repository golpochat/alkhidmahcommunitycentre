"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  exitFullscreen,
  isFullscreen,
  requestFullscreen,
  subscribeFullscreenChange,
} from "@/lib/fullscreen";

const EXIT_HOLD_MS = 2000;
const SESSION_KEY = "display-fullscreen-session";

interface DisplayFullscreenControlsProps {
  autoFullscreen: boolean;
}

export function DisplayFullscreenControls({
  autoFullscreen,
}: DisplayFullscreenControlsProps) {
  const [fullscreen, setFullscreen] = useState(false);
  const [promptVisible, setPromptVisible] = useState(false);
  const holdTimer = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => {
      const active = isFullscreen();
      setFullscreen(active);
      if (active) {
        setPromptVisible(false);
        sessionStorage.setItem(SESSION_KEY, "entered");
      }
    };

    sync();
    return subscribeFullscreenChange(sync);
  }, []);

  useEffect(() => {
    if (!autoFullscreen || fullscreen) {
      setPromptVisible(false);
      return;
    }

    const sessionState = sessionStorage.getItem(SESSION_KEY);
    setPromptVisible(sessionState !== "entered");
  }, [autoFullscreen, fullscreen]);

  function clearHold() {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }

  function startHold() {
    clearHold();
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null;
      void exitFullscreen().catch(() => undefined);
    }, EXIT_HOLD_MS);
  }

  async function enterFullscreen() {
    try {
      await requestFullscreen();
    } catch {
      setPromptVisible(false);
      return;
    }

    if (!isFullscreen()) {
      setPromptVisible(false);
    }
  }

  return (
    <>
      {promptVisible ? (
        <button
          type="button"
          className="display-fullscreen-prompt"
          onClick={() => {
            void enterFullscreen();
          }}
        >
          <span className="display-fullscreen-prompt-title">Tap to start display</span>
          <span className="display-fullscreen-prompt-copy">
            Full screen hides the browser bar. Press ESC, or hold the bottom-left
            corner for 2 seconds, to leave full screen.
          </span>
        </button>
      ) : null}

      {!fullscreen && !promptVisible ? (
        <Button
          type="button"
          variant="outline"
          className="display-fullscreen-button"
          onClick={() => {
            void enterFullscreen();
          }}
        >
          <Maximize2 className="mr-2 h-4 w-4" />
          Go Full Screen
        </Button>
      ) : null}

      {fullscreen ? (
        <button
          type="button"
          className="display-fullscreen-exit-pad"
          aria-label="Hold for 2 seconds to leave full screen"
          onPointerDown={startHold}
          onPointerUp={clearHold}
          onPointerCancel={clearHold}
          onPointerLeave={clearHold}
        />
      ) : null}
    </>
  );
}
