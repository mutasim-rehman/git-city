import { useEffect, useRef, useState } from "react";
import { districtAt } from "@/lib/city/districts";
import { HILL } from "@/lib/city/genesis/homes";

/** The name of the district, on a caption for a few seconds, each time you come into another one. */
export function DistrictName({ pose, hidden }: { pose: { x: number; z: number } | null; hidden: boolean }) {
  const here = pose ? districtAt(pose.x, pose.z) : null;
  const [shown, show] = useState("");
  const last = useRef("");
  useEffect(() => {
    if (!here || here === last.current) return;
    // Wait a moment, so that driving along a border does not call out both names in turn.
    const enter = window.setTimeout(() => {
      // You know where you are when the game opens, unless that is up on the hill.
      if (last.current || here === HILL.name) show(here);
      last.current = here;
    }, 450);
    return () => window.clearTimeout(enter);
  }, [here]);
  useEffect(() => {
    if (!shown) return;
    const leave = window.setTimeout(() => show(""), 4000);
    return () => window.clearTimeout(leave);
  }, [shown]);
  if (!shown || hidden) return null;
  return (
    <div className="pp district-name" role="status">
      <strong>{shown}</strong>
      {shown === HILL.name && <small>{HILL.drive}</small>}
    </div>
  );
}
