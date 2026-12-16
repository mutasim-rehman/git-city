"use client";
import { useMemo } from "react";
import type { PositionedBuilding } from "@/lib/types";
import { district } from "@/lib/district/district";
import { CommunityMeshes } from "./CommunityMeshes";
export default function CityCommunityBuildings({
  buildings,
}: {
  buildings: PositionedBuilding[];
}) {
  const placements = useMemo(
    () =>
      buildings.flatMap((b) => {
        if (b.communityIndex === undefined) return [];
        const design = district[b.communityIndex];
        return [
          {
            owner: b.communityIndex,
            x: b.x,
            z: b.z,
            sx: b.width / 14,
            sz: b.depth / 14,
            sy: b.height / design.height,
          },
        ];
      }),
    [buildings],
  );
  return <CommunityMeshes placements={placements} />;
}
