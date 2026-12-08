import Atlas from "@/components/Atlas";
import Chapters from "@/components/reading/Chapters";
import FieldNotes from "@/components/reading/FieldNotes";
export default function Home() {
  return (
    <Atlas notes={<FieldNotes />}>
      <Chapters />
    </Atlas>
  );
}
