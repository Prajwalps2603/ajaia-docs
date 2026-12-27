"use client";

import { Dropdown } from "./Dropdown";

export interface MenuItem {
  label: string;
  shortcut?: string;
  onSelect: () => void;
}

export interface Menu {
  label: string;
  /** "line" draws a separator. */
  items: (MenuItem | "line")[];
}

export function MenuBar({ menus }: { menus: Menu[] }) {
  return (
    <nav className="menubar" aria-label="Menus">
      {menus.map((menu) => (
        <Dropdown key={menu.label} label={menu.label} trigger={menu.label} buttonClass="menu-title">
          {menu.items.map((item, index) =>
            item === "line" ? (
              <hr key={index} />
            ) : (
              <button key={item.label} type="button" className="dropdown-item" onClick={item.onSelect}>
                <span>{item.label}</span>
                {item.shortcut && <kbd>{item.shortcut}</kbd>}
              </button>
            ),
          )}
        </Dropdown>
      ))}
    </nav>
  );
}
