const exams = [
  {
    name: "SSC",
    papers: "CGL, CHSL, MTS, GD Constable",
    subjects: "Reasoning, General Awareness, Quantitative Aptitude, English",
  },
  {
    name: "Banking",
    papers: "IBPS PO and Clerk, SBI PO and Clerk, IBPS RRB",
    subjects: "Reasoning, Quantitative Aptitude, English, Banking Awareness",
  },
  {
    name: "Railway",
    papers: "RRB NTPC, Group D, ALP, Technician",
    subjects: "Mathematics, Reasoning, General Science, General Awareness",
  },
];

// A table on wide screens; each row stacks on phones.
export function ExamTable() {
  return (
    <table className="mt-8 block w-full text-left md:table">
      <thead className="sr-only md:not-sr-only md:table-header-group">
        <tr className="text-soft">
          <th scope="col" className="py-2 font-medium md:w-[22%]">Exam</th>
          <th scope="col" className="py-2 font-medium md:w-[39%]">Papers</th>
          <th scope="col" className="py-2 font-medium md:w-[39%]">Main subjects</th>
        </tr>
      </thead>
      <tbody className="block border-b border-rose md:table-row-group">
        {exams.map((exam) => (
          <tr key={exam.name} className="block border-t border-rose py-4 align-top md:table-row">
            <th
              scope="row"
              className="block text-[1.6rem] leading-tight font-bold font-stretch-[85%] md:table-cell md:py-4.5"
            >
              {exam.name}
            </th>
            <td className="mt-1.5 block md:table-cell md:py-4.5 md:pr-6">{exam.papers}</td>
            <td className="mt-1.5 block text-soft md:table-cell md:py-4.5 md:text-ink">
              {exam.subjects}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
