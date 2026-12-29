import { NavLink } from "react-router-dom";
import { navigationItems } from "@/app/navigation";
import { isFeatureEnabled } from "@/app/featureFlags";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/utils/cx";
import "./layout.css";

/** Desktop navigation, generated from the shared navigation config. */
export function Sidebar() {
  const items = navigationItems.filter((item) => !item.feature || isFeatureEnabled(item.feature));
  const main = items.filter((i) => i.id !== "settings");
  const footer = items.filter((i) => i.id === "settings");
  const link = (item: (typeof items)[number]) => (
    <NavLink
      key={item.id}
      to={item.route}
      className={({ isActive }) => cx("fk-navitem", item.placeholder && "fk-navitem--placeholder", isActive && "is-active")}
    >
      <Icon name={item.icon} className="fk-navitem__icon" />
      <span>{item.label}</span>
    </NavLink>
  );
  return (
    <nav className="fk-sidebar" aria-label="Primary">
      <div className="fk-sidebar__group">{main.map(link)}</div>
      <div className="fk-sidebar__group fk-sidebar__group--footer">{footer.map(link)}</div>
    </nav>
  );
}
