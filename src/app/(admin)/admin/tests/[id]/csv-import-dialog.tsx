"use client";

import * as React from "react";
import Papa from "papaparse";
import { saveQuestionsAction } from "../actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";

const CSV_TEMPLATE = [
  "section,question_en,question_hi,option_a_en,option_a_hi,option_b_en,option_b_hi,option_c_en,option_c_hi,option_d_en,option_d_hi,correct_option,explanation_en,explanation_hi",
  'General Awareness,What is the capital of Rajasthan?,राजस्थान की राजधानी क्या है?,Jodhpur,जोधपुर,Jaipur,जयपुर,Udaipur,उदयपुर,Kota,कोटा,B,Jaipur is the capital of Rajasthan.,जयपुर राजस्थान की राजधानी है।',
  'Quantitative Aptitude,What is 15% of 200?,200 का 15% कितना है?,20,20,25,25,30,30,35,35,C,"200 × 15 / 100 = 30","200 × 15 / 100 = 30"',
].join("\n");

interface ParsedQuestionRow {
  section: string;
  question_en: string;
  question_hi: string;
  option_a_en: string;
  option_a_hi: string;
  option_b_en: string;
  option_b_hi: string;
  option_c_en: string;
  option_c_hi: string;
  option_d_en: string;
  option_d_hi: string;
  correct_option: "A" | "B" | "C" | "D";
  explanation_en: string;
  explanation_hi: string;
}

const VALID_OPTIONS = new Set(["A", "B", "C", "D"]);

export function CsvImportDialog({
  testId,
  open,
  onClose,
}: {
  testId: string;
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [rows, setRows] = React.useState<ParsedQuestionRow[]>([]);
  const [errors, setErrors] = React.useState<string[]>([]);
  const [warnings, setWarnings] = React.useState<string[]>([]);
  const [importing, setImporting] = React.useState(false);

  function downloadTemplate() {
    const blob = new Blob(["\uFEFF" + CSV_TEMPLATE], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "questions-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleFileChange(file: File | null) {
    setRows([]);
    setErrors([]);
    setWarnings([]);
    if (!file) return;

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete(results) {
        const nextErrors: string[] = [];
        const nextWarnings: string[] = [];
        const parsedRows: ParsedQuestionRow[] = [];

        if (results.errors.length > 0) {
          for (const err of results.errors) {
            nextErrors.push(
              `Row ${(err.row ?? 0) + 2}: ${err.message}`
            );
          }
        }

        if (results.data.length === 0) {
          nextErrors.push("The CSV file contains no data rows.");
        }

        if (results.data.length > 200) {
          nextErrors.push(
            `CSV has ${results.data.length} rows; the maximum is 200 rows per file.`
          );
        }

        results.data.forEach((raw, index) => {
          const rowNum = index + 2; // 1-based + header row
          const get = (key: string) => (raw[key] ?? "").trim();

          const question_en = get("question_en");
          const option_a_en = get("option_a_en");
          const option_b_en = get("option_b_en");
          const option_c_en = get("option_c_en");
          const option_d_en = get("option_d_en");
          const rawCorrect = get("correct_option").toUpperCase();

          if (!question_en) {
            nextErrors.push(`Row ${rowNum}: question_en is required.`);
          }
          if (!option_a_en || !option_b_en || !option_c_en || !option_d_en) {
            nextErrors.push(
              `Row ${rowNum}: option_a_en through option_d_en are required.`
            );
          }
          if (!VALID_OPTIONS.has(rawCorrect)) {
            nextErrors.push(
              `Row ${rowNum}: correct_option must be A, B, C, or D.`
            );
          }

          let copiedHindi = false;
          const pickHi = (hiKey: string, enVal: string) => {
            const hiVal = get(hiKey);
            if (!hiVal && enVal) {
              copiedHindi = true;
              return enVal;
            }
            return hiVal;
          };

          const question_hi = pickHi("question_hi", question_en);
          const option_a_hi = pickHi("option_a_hi", option_a_en);
          const option_b_hi = pickHi("option_b_hi", option_b_en);
          const option_c_hi = pickHi("option_c_hi", option_c_en);
          const option_d_hi = pickHi("option_d_hi", option_d_en);
          const explanation_en = get("explanation_en");
          const explanation_hi = pickHi("explanation_hi", explanation_en);

          if (copiedHindi) {
            nextWarnings.push(
              `Row ${rowNum}: blank Hindi cell(s) copied from English.`
            );
          }

          parsedRows.push({
            section: get("section") || "General",
            question_en,
            question_hi,
            option_a_en,
            option_a_hi,
            option_b_en,
            option_b_hi,
            option_c_en,
            option_c_hi,
            option_d_en,
            option_d_hi,
            correct_option: (VALID_OPTIONS.has(rawCorrect)
              ? rawCorrect
              : "A") as "A" | "B" | "C" | "D",
            explanation_en,
            explanation_hi,
          });
        });

        setErrors(nextErrors);
        setWarnings(nextWarnings);
        setRows(parsedRows);
      },
    });
  }

  async function handleImport() {
    if (errors.length > 0 || rows.length === 0) return;

    setImporting(true);
    const res = await saveQuestionsAction({
      testId,
      questions: rows,
    });
    setImporting(false);

    if (!res.ok) {
      setErrors([res.error ?? "Import failed."]);
      return;
    }

    toast(`Imported ${rows.length} question(s).`, "success");
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!importing) onClose();
      }}
      title="Import questions from CSV"
      description="Save your spreadsheet as CSV UTF-8 so Hindi text stays intact. Limit 200 rows."
      className="max-w-4xl max-h-[90vh] overflow-y-auto"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={importing}
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            className="block text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={downloadTemplate}
          >
            Download template CSV
          </Button>
        </div>

        {errors.length > 0 ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            <p className="font-semibold">
              Fix {errors.length} error(s) before importing:
            </p>
            <ul className="mt-1 list-disc pl-5 text-xs space-y-0.5">
              {errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {warnings.length > 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-semibold">Warnings ({warnings.length}):</p>
            <ul className="mt-1 list-disc pl-5 text-xs space-y-0.5">
              {warnings.slice(0, 8).map((w, i) => (
                <li key={i}>{w}</li>
              ))}
              {warnings.length > 8 ? (
                <li>...and {warnings.length - 8} more</li>
              ) : null}
            </ul>
          </div>
        ) : null}

        {rows.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600">
              Preview ({rows.length} row{rows.length === 1 ? "" : "s"})
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Question (EN / HI)</TableHead>
                  <TableHead>Answer</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice(0, 10).map((row, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="text-xs text-slate-500">
                      {idx + 1}
                    </TableCell>
                    <TableCell className="text-xs">{row.section}</TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-slate-900">
                        {row.question_en}
                      </div>
                      <div className="text-xs text-slate-500">
                        {row.question_hi}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="accent">{row.correct_option}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {rows.length > 10 ? (
              <p className="text-xs text-slate-500">
                Showing first 10 of {rows.length} rows.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" disabled={importing} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            loading={importing}
            disabled={errors.length > 0 || rows.length === 0}
            onClick={handleImport}
          >
            Import {rows.length > 0 ? `${rows.length} questions` : ""}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
