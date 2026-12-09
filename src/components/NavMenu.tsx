"use client";

import { ObjectList } from "./ObjectList";

/**
 * Vänsterkolumnen: allt som står i layouten.
 *
 * Stegen stod här förut, ovanför listan. De ligger nu i sidhuvudet, där de
 * ryms på en rad, så att kolumnen kan ägnas åt det man faktiskt ritat.
 */
export function NavMenu() {
  return (
    <aside className="scroll-thin flex h-full w-[256px] flex-none flex-col overflow-y-auto border-r border-divider bg-[#fafafa]">
      <ObjectList />
    </aside>
  );
}
