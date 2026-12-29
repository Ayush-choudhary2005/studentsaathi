import { ExamTable } from "@/components/exam-table";
import { OmrSheet } from "@/components/omr-sheet";
import { SampleQuestion } from "@/components/sample-question";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

const features = [
  { title: "Notes", text: "PDF notes arranged by exam and subject." },
  { title: "Practice tests", text: "Multiple-choice tests with a timer and negative marking." },
  { title: "Test record", text: "Every test you take is saved with your score and answers." },
  { title: "Exam updates", text: "Form dates, exam dates and changes for upcoming exams." },
];

const section = "py-[clamp(3.5rem,8vw,6rem)]";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <div className="overflow-hidden border-y border-rose">
          <div className="wrap grid gap-10 pt-12 md:h-[min(560px,78vh)] md:min-h-[480px] md:grid-cols-[1.05fr_1fr] md:items-center md:gap-14 md:pt-0">
            <div>
              <h1 className="text-[clamp(2.7rem,5.6vw,4.4rem)]">
                Prepare for SSC, banking and railway exams
              </h1>
              <p className="mt-6 max-w-[31rem] text-xl text-soft">
                Notes, practice tests and exam updates in one place, in Hindi and English.
              </p>
            </div>
            <div className="h-[250px] overflow-hidden border-x border-rose px-2 md:h-auto md:self-stretch md:overflow-visible">
              <OmrSheet />
            </div>
          </div>
        </div>

        <section id="exams" className={section}>
          <div className="wrap">
            <h2>Exams we cover</h2>
            <ExamTable />
          </div>
        </section>

        <section id="portal" className={`bg-tint ${section}`}>
          <div className="wrap grid items-start gap-10 md:grid-cols-[1fr_1.05fr] md:gap-14">
            <div>
              <h2>What the portal has</h2>
              <dl className="mt-7 space-y-5">
                {features.map((feature) => (
                  <div key={feature.title}>
                    <dt className="text-xl font-bold">{feature.title}</dt>
                    <dd>{feature.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <SampleQuestion />
          </div>
        </section>

        <section id="about" className={section}>
          <div className="wrap">
            <h2>About StudentSaathi</h2>
            <div className="mt-5 max-w-[42rem] space-y-5">
              <p>
                Saathi means companion. StudentSaathi is for students preparing for government
                exams who want their notes, tests and exam dates together instead of spread across
                many sites and groups.
              </p>
              <p>Create a free account to see exam updates, read notes and take practice tests.</p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
