"use client";
import { useState } from "react";
import { useEye } from "@/lib/state";
import { Icon } from "../Icons";
import { useReading } from "./ReadingContext";

export function Wordmark() {
  return <span className="wordmark">IRIS.</span>;
}
export default function Header() {
  const [menu, setMenu] = useState(false);
  const chapter = useEye((s) => s.chapter),
    explore = useEye((s) => s.explore);
  const { openExplorer } = useReading();
  const active =
    chapter === 4
      ? "colour"
      : chapter >= 1 && chapter <= 3
        ? "anatomy"
        : "overview";
  const open = () => {
    setMenu(false);
    openExplorer();
  };
  return (
    <header className="masthead" inert={explore}>
      <a
        href="#overview"
        aria-label="IRIS overview"
        onClick={() => setMenu(false)}
      >
        <Wordmark />
      </a>
      <nav aria-label="Main navigation" id="navigation" data-open={menu}>
        {["overview", "anatomy", "colour", "explore"].map((id) => (
          <a
            key={id}
            href={"#" + id}
            aria-current={id === active ? "location" : undefined}
            onClick={(e) => {
              if (id === "explore") {
                e.preventDefault();
                open();
              } else setMenu(false);
            }}
          >
            {id[0].toUpperCase() + id.slice(1)}
          </a>
        ))}
      </nav>
      <div className="header-actions">
        <button className="enter" onClick={open}>
          <Icon name="return" size={15} />
          Enter experience
        </button>
        <button
          className="hamburger"
          aria-label="Toggle navigation"
          aria-controls="navigation"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          <Icon name={menu ? "close" : "menu"} />
        </button>
      </div>
    </header>
  );
}
