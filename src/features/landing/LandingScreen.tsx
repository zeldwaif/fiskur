import { useEffect, useRef } from "react";
import { appConfig } from "@/app/config";
import { Icon } from "@/components/ui/Icon";
import { motion } from "@/theme/motion";
import "./landing.css";

/**
 * Full-screen entry overlay. It only handles input; the parent (App) coordinates the
 * simultaneous slide of landing-out + app-in. Styling/timing come from the design system.
 */
export function LandingScreen({ exiting, onBegin }: { exiting: boolean; onBegin: () => void }) {
  const done = useRef(false);

  function begin() {
    if (done.current) return; // prevent repeated inputs during the transition
    done.current = true;
    onBegin();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); begin(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={`fk-landing${exiting ? " fk-landing--exit" : ""}`}
      style={{ ["--landing-exit" as string]: motion.landing.outgoingTransform }}
      role="button"
      tabIndex={0}
      aria-label={`${appConfig.appName}. Press anywhere to continue.`}
      onClick={begin}
    >
      <div className="fk-landing__content">
        <span className="fk-landing__mark" aria-hidden="true">
          <Icon name="fish" size={34} />
        </span>
        <h1 className="fk-landing__title">{appConfig.appName}</h1>
        <p className="fk-landing__tagline">Map your spots. Log every catch. Know what's biting.</p>
        <span className="fk-landing__cta">
          Start fishing <span aria-hidden="true">→</span>
        </span>
        <p className="fk-landing__credit">{appConfig.creatorCredit}</p>
      </div>
      <svg className="fk-landing__waves" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
        <path className="fk-landing__wave fk-landing__wave--back" d="M-240 120c120-30 240-30 360 0s240 30 360 0 240-30 360 0 240 30 360 0 240-30 360 0 240 30 360 0v100H-240Z" />
        <path className="fk-landing__wave fk-landing__wave--front" d="M-320 150c160-36 320-36 480 0s320 36 480 0 320-36 480 0 320 36 480 0v70H-320Z" />
      </svg>
    </div>
  );
}
