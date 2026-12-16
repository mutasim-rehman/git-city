import { computeCityLayout } from "./layout";
self.onmessage = ({ data }) => self.postMessage(computeCityLayout(data));
