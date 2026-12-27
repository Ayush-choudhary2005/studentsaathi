export type StagedQuestion = {
  question_text: string;
  question_text_hi: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: "A" | "B" | "C" | "D";
  explanation: string;
};

const VALID_OPTIONS = new Set(["A", "B", "C", "D"]);

function getCell(row: Record<string, unknown>, keys: string[]): string {
  for (const [rawKey, value] of Object.entries(row)) {
    const normalized = rawKey.trim().toLowerCase().replace(/\s+/g, "_");
    if (keys.includes(normalized)) {
      return String(value ?? "").trim();
    }
  }
  return "";
}

export async function parseMcqFile(
  file: File,
): Promise<{ rows: StagedQuestion[]; errors: string[] }> {
  // Loaded on demand: the spreadsheet parser is large and only needed for imports.
  const [XLSX, buffer] = await Promise.all([import("xlsx"), file.arrayBuffer()]);
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    return { rows: [], errors: ["The uploaded file has no sheets."] };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

  if (rawRows.length === 0) {
    return { rows: [], errors: ["No rows found in the uploaded file."] };
  }

  const rows: StagedQuestion[] = [];
  const errors: string[] = [];

  rawRows.forEach((rawRow, index) => {
    const rowNum = index + 2; // +1 for 1-based, +1 for header row
    const question_text = getCell(rawRow, ["question_text", "question", "question_en"]);
    const question_text_hi = getCell(rawRow, ["question_text_hi", "question_hi", "hindi_question"]);
    const option_a = getCell(rawRow, ["option_a", "a"]);
    const option_b = getCell(rawRow, ["option_b", "b"]);
    const option_c = getCell(rawRow, ["option_c", "c"]);
    const option_d = getCell(rawRow, ["option_d", "d"]);
    const rawCorrect = getCell(rawRow, ["correct_option", "correct", "answer"]).toUpperCase();
    const explanation = getCell(rawRow, ["explanation", "solution"]);

    if (!question_text || !option_a || !option_b || !option_c || !option_d) {
      errors.push(`Row ${rowNum}: Missing question text or one of options A–D.`);
      return;
    }

    if (!VALID_OPTIONS.has(rawCorrect)) {
      errors.push(`Row ${rowNum}: correct_option must be A, B, C, or D (got "${rawCorrect || "empty"}").`);
      return;
    }

    rows.push({
      question_text,
      question_text_hi,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_option: rawCorrect as "A" | "B" | "C" | "D",
      explanation,
    });
  });

  return { rows, errors };
}

export function downloadMcqCsvTemplate() {
  const headers = [
    "question_text",
    "question_text_hi",
    "option_a",
    "option_b",
    "option_c",
    "option_d",
    "correct_option",
    "explanation",
  ];
  const sampleRow = [
    '"A train 150 m long is running at 54 km/h. How long will it take to pass a pole?"',
    '"150 मीटर लंबी रेलगाड़ी 54 किमी/घंटा की चाल से चल रही है। वह एक खंभे को कितने समय में पार करेगी?"',
    '"8 seconds"',
    '"10 seconds"',
    '"12 seconds"',
    '"15 seconds"',
    "B",
    '"54 km/h = 15 m/s, so 150 / 15 = 10 seconds."',
  ];

  const csvContent = `${headers.join(",")}\n${sampleRow.join(",")}\n`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "studentsaathi-mcq-template.csv";
  link.click();
  URL.revokeObjectURL(url);
}
