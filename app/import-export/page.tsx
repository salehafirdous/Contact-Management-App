"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/lib/auth/context";
import { canAccessZipCode } from "@/lib/permissions";
import {
  downloadCsvFile,
  parseCsvText,
  toCsvString,
} from "@/lib/utils/csv";
import { formatDate } from "@/lib/utils/format";
import { formatUSPhone, normalizeUSPhone } from "@/lib/utils/phone";
import { isValidZipFormat, lookupZip } from "@/lib/utils/zip-lookup";
import { EmptyState } from "@/components/shared/empty-state";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ShieldAlert,
  Upload,
} from "lucide-react";

type TargetField = "name" | "phone" | "email" | "zipCode" | "occupation";

interface ColumnMapping {
  name: string;
  phone: string;
  email: string;
  zipCode: string;
  occupation: string;
}

interface ValidatedRow {
  rowNumber: number;
  name: string;
  phone: string;
  normalizedPhone: string | null;
  email: string;
  zipCode: string;
  city: string;
  state: string;
  occupation: string;
  errors: string[];
  isValid: boolean;
}

const SAMPLE_CSV = `Full Name,Phone,Email,ZIP Code,Occupation
Rashid Mehmood,713-555-8811,rashid.mehmood@example.com,77056,Physician
Zeeshan Haider,+1 713 555 8812,zeeshan.haider@example.com,77074,Software Engineer
Invalid Zip Entry,713-555-8813,badzip@example.com,99999,Accountant
Duplicate Phone Entry,713-555-1101,dup@example.com,77056,Engineer`;

export default function ImportExportPage() {
  const {
    currentUser,
    permissions,
    contacts,
    accessibleContacts,
    importContactsBulk,
    recordCsvExport,
  } = useApp();

  const [fileName, setFileName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    name: "",
    phone: "",
    email: "",
    zipCode: "",
    occupation: "",
  });
  const [previewFilter, setPreviewFilter] = useState<"all" | "valid" | "invalid">("all");
  const [importDoneCount, setImportDoneCount] = useState<number | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setImportDoneCount(null);

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const parsed = parseCsvText(text);
      if (parsed.length < 2) {
        setHeaders([]);
        setRawRows([]);
        return;
      }
      const csvHeaders = parsed[0];
      const csvBody = parsed.slice(1);
      setHeaders(csvHeaders);
      setRawRows(csvBody);

      const autoFind = (patterns: string[]) =>
        csvHeaders.find((h) =>
          patterns.some((p) => h.toLowerCase().includes(p))
        ) ?? "";

      setMapping({
        name: autoFind(["name", "full name"]),
        phone: autoFind(["phone", "mobile", "cell"]),
        email: autoFind(["email", "e-mail"]),
        zipCode: autoFind(["zip", "postal"]),
        occupation: autoFind(["occupation", "job", "title"]),
      });
    };
    reader.readAsText(file);
  };

  const validatedRows: ValidatedRow[] = useMemo(() => {
    if (!currentUser || headers.length === 0 || rawRows.length === 0) return [];

    const existingPhones = new Set(contacts.map((c) => c.phone));
    const seenInFile = new Set<string>();

    const getCell = (row: string[], headerName: string) => {
      if (!headerName) return "";
      const idx = headers.indexOf(headerName);
      return idx >= 0 ? (row[idx] ?? "").trim() : "";
    };

    return rawRows.map((row, index) => {
      const rowNumber = index + 2;
      const name = getCell(row, mapping.name);
      const phone = getCell(row, mapping.phone);
      const email = getCell(row, mapping.email);
      const zipCode = getCell(row, mapping.zipCode);
      const occupation = getCell(row, mapping.occupation);

      const errors: string[] = [];

      if (!name || name.length < 2) {
        errors.push("Missing or invalid full name");
      }

      const normalizedPhone = normalizeUSPhone(phone);
      if (!normalizedPhone) {
        errors.push("Invalid 10-digit US phone number");
      } else if (existingPhones.has(normalizedPhone)) {
        errors.push("Duplicate phone number (already exists)");
      } else if (seenInFile.has(normalizedPhone)) {
        errors.push("Duplicate phone number within CSV");
      } else {
        seenInFile.add(normalizedPhone);
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push("Invalid email address");
      }

      const zipEntry = isValidZipFormat(zipCode) ? lookupZip(zipCode) : null;
      if (!isValidZipFormat(zipCode)) {
        errors.push("ZIP code must be 5 digits");
      } else if (!zipEntry) {
        errors.push("ZIP code not in US directory");
      } else if (
        !canAccessZipCode(currentUser, zipCode, zipEntry.city, zipEntry.state)
      ) {
        errors.push(
          `ZIP ${zipCode} (${zipEntry.city}) is outside your geographical scope`
        );
      }

      return {
        rowNumber,
        name,
        phone,
        normalizedPhone,
        email,
        zipCode,
        city: zipEntry?.city ?? "",
        state: zipEntry?.state ?? "",
        occupation,
        errors,
        isValid: errors.length === 0,
      };
    });
  }, [currentUser, headers, rawRows, mapping, contacts]);

  const validRows = validatedRows.filter((r) => r.isValid);
  const invalidRows = validatedRows.filter((r) => !r.isValid);

  const displayedRows =
    previewFilter === "valid"
      ? validRows
      : previewFilter === "invalid"
      ? invalidRows
      : validatedRows;

  if (!permissions.canImportContacts && !permissions.canExportContacts) {
    return (
      <AppShell>
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" />}
          title="Import / Export Restricted"
          description="Your current role does not have permission to import or export contact records."
        />
      </AppShell>
    );
  }

  const handleDownloadSample = () => {
    downloadCsvFile("contacts-import-sample.csv", SAMPLE_CSV);
  };

  const handleDownloadErrorReport = () => {
    if (invalidRows.length === 0) return;
    const csv = toCsvString(
      ["Row", "Name", "Phone", "Email", "ZIP Code", "Occupation", "Errors"],
      invalidRows.map((r) => [
        String(r.rowNumber),
        r.name,
        r.phone,
        r.email,
        r.zipCode,
        r.occupation,
        r.errors.join("; "),
      ])
    );
    downloadCsvFile("contacts-import-errors.csv", csv);
  };

  const handleImportValid = () => {
    if (validRows.length === 0) return;
    const created = importContactsBulk(
      validRows.map((r) => ({
        name: r.name,
        phone: r.normalizedPhone ?? r.phone,
        email: r.email,
        zipCode: r.zipCode,
        city: r.city,
        state: r.state,
        occupation: r.occupation,
      }))
    );
    setImportDoneCount(created.length);
    setHeaders([]);
    setRawRows([]);
    setFileName(null);
  };

  const handleExportCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    const scopeSlug = (currentUser?.city || currentUser?.state || "usa")
      .toLowerCase()
      .replace(/\s+/g, "-");
    const genderSlug = (currentUser?.genderGroup || "group").toLowerCase();
    const filename = `contacts-${genderSlug}-${scopeSlug}-${today}.csv`;

    const csv = toCsvString(
      [
        "Name",
        "Phone",
        "Email",
        "ZIP Code",
        "City",
        "State",
        "Occupation",
        "Status",
        "Added Date",
      ],
      accessibleContacts.map((c) => [
        c.name,
        formatUSPhone(c.phone),
        c.email,
        c.zipCode,
        c.city,
        c.state,
        c.occupation,
        c.status,
        formatDate(c.createdAt),
      ])
    );

    downloadCsvFile(filename, csv);
    recordCsvExport(accessibleContacts.length, filename);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Export Section */}
        {permissions.canExportContacts && (
          <div className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Export Accessible Contacts
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Download {accessibleContacts.length} contact record
                {accessibleContacts.length === 1 ? "" : "s"} within your{" "}
                {currentUser?.genderGroup} Group scope as a CSV file.
              </p>
            </div>
            <button
              type="button"
              disabled={accessibleContacts.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 shrink-0"
            >
              <Download className="h-4 w-4 text-slate-600" />
              Export CSV ({accessibleContacts.length})
            </button>
          </div>
        )}

        {/* Import Section */}
        {permissions.canImportContacts && (
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Import Contacts from CSV
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload a CSV file, map columns, validate phone/ZIP/duplicates,
                  and import valid records into your {currentUser?.genderGroup}{" "}
                  Group.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 self-start"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Download Sample CSV
              </button>
            </div>

            {importDoneCount !== null && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Successfully imported{" "}
                  <span className="font-semibold">{importDoneCount}</span>{" "}
                  contact{importDoneCount === 1 ? "" : "s"} into LocalStorage.
                </span>
              </div>
            )}

            {/* Step 1: File Upload */}
            <label className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50/50 px-6 py-8 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/20 transition-colors">
              <Upload className="h-6 w-6 text-slate-400" />
              <p className="mt-2 text-xs font-medium text-slate-800">
                {fileName
                  ? `Selected: ${fileName}`
                  : "Click to upload a .csv file"}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Required columns: Name, US Phone, 5-digit ZIP Code
              </p>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {/* Step 2: Column Mapping */}
            {headers.length > 0 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                    Column Mapping
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {(
                      [
                        { key: "name", label: "Full Name *" },
                        { key: "phone", label: "Phone *" },
                        { key: "email", label: "Email" },
                        { key: "zipCode", label: "ZIP Code *" },
                        { key: "occupation", label: "Occupation" },
                      ] as { key: TargetField; label: string }[]
                    ).map((field) => (
                      <div key={field.key}>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          {field.label}
                        </label>
                        <select
                          value={mapping[field.key]}
                          onChange={(e) =>
                            setMapping((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                        >
                          <option value="">— Unmapped —</option>
                          {headers.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Validation Summary & Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewFilter("all")}
                      className={`rounded px-2.5 py-1 font-medium ${
                        previewFilter === "all"
                          ? "bg-slate-900 text-white"
                          : "bg-white border border-slate-200 text-slate-700"
                      }`}
                    >
                      All ({validatedRows.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewFilter("valid")}
                      className={`rounded px-2.5 py-1 font-medium ${
                        previewFilter === "valid"
                          ? "bg-emerald-700 text-white"
                          : "bg-emerald-50 border border-emerald-200 text-emerald-700"
                      }`}
                    >
                      Valid ({validRows.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewFilter("invalid")}
                      className={`rounded px-2.5 py-1 font-medium ${
                        previewFilter === "invalid"
                          ? "bg-rose-700 text-white"
                          : "bg-rose-50 border border-rose-200 text-rose-700"
                      }`}
                    >
                      Invalid ({invalidRows.length})
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {invalidRows.length > 0 && (
                      <button
                        type="button"
                        onClick={handleDownloadErrorReport}
                        className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Error Report
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={validRows.length === 0}
                      onClick={handleImportValid}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-45"
                    >
                      Import {validRows.length} Valid Record
                      {validRows.length === 1 ? "" : "s"}
                    </button>
                  </div>
                </div>

                {/* Preview Table */}
                <div className="overflow-x-auto rounded-md border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Name</th>
                        <th className="px-3 py-2">Phone</th>
                        <th className="px-3 py-2">ZIP / Location</th>
                        <th className="px-3 py-2">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayedRows.map((r) => (
                        <tr key={r.rowNumber}>
                          <td className="px-3 py-2 font-mono text-slate-500">
                            {r.rowNumber}
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {r.name || "—"}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-700">
                            {r.normalizedPhone
                              ? formatUSPhone(r.normalizedPhone)
                              : r.phone || "—"}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {r.zipCode || "—"}
                            {r.city ? ` (${r.city}, ${r.state})` : ""}
                          </td>
                          <td className="px-3 py-2">
                            {r.isValid ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Ready
                              </span>
                            ) : (
                              <span className="inline-flex items-start gap-1 text-rose-700">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                <span>{r.errors.join(" · ")}</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
