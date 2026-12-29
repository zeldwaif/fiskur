import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { appConfig } from "@/app/config";
import { Icon } from "@/components/ui/Icon";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useIsMobile } from "@/hooks/useMediaQuery";
import "./layout.css";

export function AppHeader({ actions }: { actions?: ReactNode }) {
  const online = useOnlineStatus();
  const isMobile = useIsMobile();
  return (
    <header className="fk-header">
      <NavLink to="/map" className="fk-header__brand" aria-label={`${appConfig.appName} home`}>
        <span className="fk-header__mark" aria-hidden="true">
          <Icon name="fish" size={18} />
        </span>
        <span>{appConfig.appName}</span>
      </NavLink>
      <span className="fk-header__spacer" />
      {!online && (
        <span className="fk-header__offline" role="status">
          <Icon name="offline" size={16} />
          Offline
        </span>
      )}
      {actions}
      {/* Settings isn't in the five-slot bottom bar, so phones reach it from here. */}
      {isMobile && (
        <NavLink to="/settings" className="fk-header__iconlink" aria-label="Settings">
          <Icon name="settings" size={20} />
        </NavLink>
      )}
    </header>
  );
}
