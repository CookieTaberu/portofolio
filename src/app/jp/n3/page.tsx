import { ComingSoonLevelView } from "@/components/jp/study/ComingSoonLevelView";
import { getLevelMeta } from "@/data/jlpt/registry";

export const metadata = {
  title: "JLPT N3 Roadmap",
};

export default function JpN3Page() {
  return <ComingSoonLevelView meta={getLevelMeta("n3")} />;
}
