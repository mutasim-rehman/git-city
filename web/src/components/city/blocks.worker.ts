import { prepare, buffers } from "./blocks";
self.onmessage = ({ data }) => {
  const block = prepare(data.lots, data.key, data.night, data.city, {
    skipBuildingIds: data.skipBuildingIds,
    revision: data.revision,
    requestId: data.requestId,
  });
  self.postMessage(block, { transfer: buffers(block) });
};
