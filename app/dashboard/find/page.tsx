import FindClient from "./FindClient";
import { PageTitle } from "@/components/dash/ui";
export default function FindPage() {
  return (<><PageTitle title="Find leads" sub="Free OpenStreetMap data. Businesses without a website are listed first." /><FindClient /></>);
}
