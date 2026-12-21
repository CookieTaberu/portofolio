import { LevelStudyWorkspace } from "@/components/jp/study/LevelStudyWorkspace";
import { n5Data } from "@/data/jlpt/n5";

export const metadata = {
  title: "JLPT N5 Stage",
};

export default function JpN5Page() {
  return <LevelStudyWorkspace data={n5Data} />;
}
