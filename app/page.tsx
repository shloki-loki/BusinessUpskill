import FrontPage from "@/components/FrontPage";
import PageHead from "@/components/PageHead";
import { getCompetitionsFile } from "@/lib/data";

export default function Home() {
  const file = getCompetitionsFile();
  return (
    <>
      <PageHead
        kicker="A1 · Front Page"
        title="What to enter, what to finish, what you've proven"
        standfirst="Your daily brief of live business, product and data competitions, matched to the roles you're working towards."
      />
      <FrontPage file={file} />
    </>
  );
}
