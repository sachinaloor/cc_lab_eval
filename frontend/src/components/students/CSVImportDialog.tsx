// src/components/students/CSVImportDialog.tsx
import React, { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Upload } from "lucide-react";
import { postStudent } from "@/lib/api";

interface CSVImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

// minimal CSV parser that supports quoted fields and commas inside quotes
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let cur: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        // escaped quote ("")
        if (i + 1 < text.length && text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += ch;
      i++;
      continue;
    } else {
      if (ch === '"') {
        inQuotes = true;
        i++;
        continue;
      }
      if (ch === ",") {
        cur.push(field);
        field = "";
        i++;
        continue;
      }
      if (ch === "\r") {
        if (i + 1 < text.length && text[i + 1] === "\n") i++;
        cur.push(field);
        field = "";
        rows.push(cur);
        cur = [];
        i++;
        continue;
      }
      if (ch === "\n") {
        cur.push(field);
        field = "";
        rows.push(cur);
        cur = [];
        i++;
        continue;
      }
      field += ch;
      i++;
    }
  }

  if (field !== "" || cur.length > 0) {
    cur.push(field);
  }
  if (cur.length > 0) rows.push(cur);
  return rows;
}

type ImportReport = {
  totalRowsInFile: number;
  parsedRows: number;
  duplicatesInFile: { rowIndex: number; roll_number: string }[];
  duplicatesInDB: { rowIndex: number; roll_number: string }[];
  inserted: { rowIndex: number; roll_number: string }[];
  failedServer: { rowIndex: number; roll_number: string; reason: string }[];
};

export const CSVImportDialog: React.FC<CSVImportDialogProps> = ({
  open,
  onOpenChange,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [reportVisible, setReportVisible] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleChooseClick = () => {
    if (!loading) {
      fileInputRef.current?.click();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setReport(null);

    try {
      const text = await file.text();
      const rows = parseCSV(text).filter(
        (r) => r.length > 0 && r.some((c) => c.trim() !== "")
      );

      if (rows.length === 0) throw new Error("CSV is empty.");

      const header = rows[0].map((h) => h.trim().toLowerCase());
      const required = ["roll_number", "name", "department", "semester"];
      for (const r of required) {
        if (!header.includes(r)) {
          throw new Error(
            `Missing required header "${r}". Expected: roll_number,name,department,semester (optional: section,email)`
          );
        }
      }
      const idx = (k: string) => header.indexOf(k);

      // 1) parse rows -> candidate payloads with rowIndex
      const fileRows: Array<{ rowIndex: number; payload: any }> = [];
      for (let i = 1; i < rows.length; i++) {
        const cols = rows[i];
        const roll = cols[idx("roll_number")]?.trim() ?? "";
        const name = cols[idx("name")]?.trim() ?? "";
        const dept = cols[idx("department")]?.trim() ?? "";
        const semRaw = cols[idx("semester")]?.trim() ?? "";
        const section =
          idx("section") !== -1 ? (cols[idx("section")]?.trim() ?? "") : "";
        const email =
          idx("email") !== -1 ? (cols[idx("email")]?.trim() ?? "") : "";

        if (!roll || !name || !dept || !semRaw) {
          // skip invalid required field rows
          continue;
        }
        const semester = Number(semRaw);
        if (Number.isNaN(semester) || semester <= 0) continue;

        fileRows.push({
          rowIndex: i + 1, // 1-based index including header
          payload: {
            roll_number: roll,
            name,
            department: dept,
            semester,
            section: section || null,
            email: email || null,
          },
        });
      }

      if (fileRows.length === 0) {
        throw new Error(
          "No valid rows found in CSV (required fields missing or invalid)."
        );
      }

      // 2) detect duplicates inside the file by roll_number
      const seen = new Map<string, number>();
      const duplicatesInFile: { rowIndex: number; roll_number: string }[] = [];
      const uniqueFileRows: typeof fileRows = [];

      for (const fr of fileRows) {
        const r = fr.payload.roll_number;
        if (seen.has(r)) {
          duplicatesInFile.push({ rowIndex: fr.rowIndex, roll_number: r });
        } else {
          seen.set(r, fr.rowIndex);
          uniqueFileRows.push(fr);
        }
      }

      // 3) attempt inserts to server for non-file-duplicates
      const inserted: { rowIndex: number; roll_number: string }[] = [];
      const duplicatesInDB: { rowIndex: number; roll_number: string }[] = [];
      const failedServer: {
        rowIndex: number;
        roll_number: string;
        reason: string;
      }[] = [];

      const results = await Promise.allSettled(
        uniqueFileRows.map((fr) => postStudent(fr.payload))
      );

      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        const fr = uniqueFileRows[i];
        if (result.status === "fulfilled") {
          inserted.push({
            rowIndex: fr.rowIndex,
            roll_number: fr.payload.roll_number,
          });
        } else {
          const reason =
            (result as PromiseRejectedResult).reason?.message ||
            String(
              (result as PromiseRejectedResult).reason || "unknown error"
            );
          const lower = reason.toLowerCase();
          const isDup =
            lower.includes("duplicate") ||
            lower.includes("23505") ||
            lower.includes("unique") ||
            lower.includes("roll number exists");
          if (isDup) {
            duplicatesInDB.push({
              rowIndex: fr.rowIndex,
              roll_number: fr.payload.roll_number,
            });
          } else {
            failedServer.push({
              rowIndex: fr.rowIndex,
              roll_number: fr.payload.roll_number,
              reason,
            });
          }
        }
      }

      const resultReport: ImportReport = {
        totalRowsInFile: rows.length - 1,
        parsedRows: fileRows.length,
        duplicatesInFile,
        duplicatesInDB,
        inserted,
        failedServer,
      };

      setReport(resultReport);
      setReportVisible(true);

      const insertedCount = inserted.length;
      const dupCount =
        duplicatesInFile.length + duplicatesInDB.length;
      const failedCount = failedServer.length;

      toast({
        title: "CSV import finished",
        description: `${insertedCount} inserted, ${dupCount} duplicates skipped, ${failedCount} failed`,
      });

      if (insertedCount > 0) onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      console.error("CSV import error:", err);
      toast({
        title: "Error",
        description: err?.message || "Failed to import CSV",
        variant: "destructive",
      });
    } finally {
      // allow selecting the same file again
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setLoading(false);
    }
  };

  return (
    <>
      {/* Main import dialog */}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import Students from CSV</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm font-medium mb-2">CSV Format:</p>
              <code className="text-xs block bg-background p-2 rounded">
                roll_number,name,department,semester,section,email
              </code>
            </div>

            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
              <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />

              {/* Hidden file input controlled via ref */}
              <input
                ref={fileInputRef}
                id="csv-upload"
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleFileUpload}
                disabled={loading}
              />

              <Button
                variant="outline"
                onClick={handleChooseClick}
                disabled={loading}
              >
                {loading ? "Importing..." : "Choose CSV File"}
              </Button>

              <p className="text-xs text-muted-foreground mt-2">
                Upload a CSV file with student data
              </p>
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report dialog listing duplicates and failures */}
      {reportVisible && report && (
        <Dialog open={reportVisible} onOpenChange={setReportVisible}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Import Report</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 text-sm max-h-[60vh] overflow-y-auto">
              <p>
                Total rows in file (not counting header):{" "}
                {report.totalRowsInFile}
              </p>
              <p>Parsed valid rows: {report.parsedRows}</p>
              <p>Inserted: {report.inserted.length}</p>
              <p>
                Duplicates inside CSV (skipped):{" "}
                {report.duplicatesInFile.length}
              </p>
              <p>
                Duplicates in database (skipped):{" "}
                {report.duplicatesInDB.length}
              </p>
              <p>
                Failed due to server error:{" "}
                {report.failedServer.length}
              </p>

              {report.duplicatesInFile.length > 0 && (
                <>
                  <div className="font-semibold mt-2">
                    File duplicates (by roll_number):
                  </div>
                  <ul className="list-disc ml-6">
                    {report.duplicatesInFile.slice(0, 50).map((d, i) => (
                      <li key={`file-dup-${i}`}>
                        Row {d.rowIndex}: {d.roll_number}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {report.duplicatesInDB.length > 0 && (
                <>
                  <div className="font-semibold mt-2">
                    Already existing in DB:
                  </div>
                  <ul className="list-disc ml-6">
                    {report.duplicatesInDB.slice(0, 50).map((d, i) => (
                      <li key={`db-dup-${i}`}>
                        Row {d.rowIndex}: {d.roll_number}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {report.failedServer.length > 0 && (
                <>
                  <div className="font-semibold mt-2">
                    Failed inserts (sample):
                  </div>
                  <ul className="list-disc ml-6">
                    {report.failedServer.slice(0, 50).map((f, i) => (
                      <li key={`fail-${i}`}>
                        Row {f.rowIndex}: {f.roll_number} — {f.reason}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <Button variant="outline" onClick={() => setReportVisible(false)}>
                Close
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};
