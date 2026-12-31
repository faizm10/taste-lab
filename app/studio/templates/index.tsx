import { memo, type ComponentType } from "react";
import type { TemplateId } from "../../../lib/studio-templates";
import { Listen, Meter, Planner, Trail } from "./apps";
import type { Page } from "./bits";
import { Poster, Rooms } from "./odd";
import { Essay, Front } from "./reading";
import { House, Market } from "./shops";
import { Agency, Bento, Index, Terminal } from "./sites";
import "./templates.css";
import "./structure.css";

// Values reach these pages as CSS variables, so moving a slider doesn’t render them again.
export const pages: Record<TemplateId, ComponentType<Page>> = {
  terminal: memo(Terminal),
  bento: memo(Bento),
  index: memo(Index),
  agency: memo(Agency),
  house: memo(House),
  market: memo(Market),
  front: memo(Front),
  essay: memo(Essay),
  meter: memo(Meter),
  planner: memo(Planner),
  listen: memo(Listen),
  trail: memo(Trail),
  poster: memo(Poster),
  rooms: memo(Rooms),
};
