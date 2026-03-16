import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { generateStaffListExcel, exportToCSV } from "@/lib/export-utils";
import { avatarColors } from "@/lib/constants";
import Papa from "papaparse";
import type { Dentist, Clinic, Evaluation, Skill } from "@shared/schema";

import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Upload,
  Download,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";

// Column mapping: CSV header (Japanese) → Dentist field name
const COLUMN_MAP: Record<string, string> = {
  "社員番号": "employeeId",
  "姓": "lastName",
  "名": "firstName",
  "姓カナ": "lastNameKana",
  "名カナ": "firstNameKana",
  "メール": "email",
  "電話番号": "phone",
  "生年月日": "birthDate",
  "性別": "gender",
  "入職日": "hireDate",
  "役職": "position",
  "雇用形態": "employmentType",
  "拠点ID": "clinicId",
  "拠点": "clinicId",
  "専門分野": "specialties",
  "備考": "notes",
};

// Reverse map for display
const FIELD_LABELS: Record<string, string> = {
  employeeId: "社員番号",
  lastName: "姓",
  firstName: "名",
  lastNameKana: "姓カナ",
  firstNameKana: "名カナ",
  email: "メール",
  phone: "電話番号",
  birthDate: "生年月日",
  gender: "性別",
  hireDate: "入職日",
  position: "役職",
  employmentType: "雇用形態",
  clinicId: "拠点ID",
  specialties: "専門分野",
  notes: "備考",
};

interface ImportResult {
  imported: number;
  failed: number;
  results: Array<{ row: number; status: string; error?: string }>;
}

interface ColumnMapping {
  csvColumn: string;
  dentistField: string;
}

export default function CsvManagement() {
  // ----- Import state -----
  const [parsedData, setParsedData] = useState<Record<string, string>[]>([]);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [columnMappings, setColumnMappings] = useState<ColumnMapping[]>([]);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ----- Export state -----
  const [exportClinicFilter, setExportClinicFilter] = useState("all");

  // ----- Queries -----
  const { data: dentists, isLoading: dentistsLoading } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then((r) => r.json()),
  });

  const { data: clinics, isLoading: clinicsLoading } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then((r) => r.json()),
  });

  const { data: evaluations } = useQuery<Evaluation[]>({
    queryKey: ["/api/evaluations"],
    queryFn: () => apiRequest("GET", "/api/evaluations").then((r) => r.json()),
  });

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
    queryFn: () => apiRequest("GET", "/api/skills").then((r) => r.json()),
  });

  // ----- Import mutation -----
  const importMutation = useMutation({
    mutationFn: async (mappedRows: Record<string, unknown>[]) => {
      const res = await apiRequest("POST", "/api/dentists/import", mappedRows);
      return (await res.json()) as ImportResult;
    },
    onSuccess: (data) => {
      setImportResult(data);
      queryClient.invalidateQueries({ queryKey: ["/api/dentists"] });
    },
  });

  // ----- CSV file handler -----
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportResult(null);
    setParseError(null);
    setParsedData([]);
    setCsvHeaders([]);
    setColumnMappings([]);

    const reader = new FileReader();
    reader.onload = (event) => {
      const csvText = event.target?.result as string;
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.errors.length > 0) {
            setParseError(
              `CSV解析エラー: ${results.errors.map((err) => err.message).join(", ")}`,
            );
            return;
          }

          const data = results.data as Record<string, string>[];
          if (data.length === 0) {
            setParseError("CSVにデータ行がありません。");
            return;
          }

          const headers = Object.keys(data[0]);
          setCsvHeaders(headers);
          setParsedData(data);

          // Auto-detect column mappings
          const mappings: ColumnMapping[] = headers.map((header) => {
            const trimmed = header.trim();
            const autoField = COLUMN_MAP[trimmed] || "";
            return { csvColumn: header, dentistField: autoField };
          });
          setColumnMappings(mappings);
        },
      });
    };
    reader.readAsText(file, "UTF-8");
  };

  // ----- Build mapped rows for import -----
  const buildMappedRows = (): Record<string, unknown>[] => {
    const clinicNameMap = new Map(
      clinics?.map((c) => [c.name, c.id]) ?? [],
    );
    // Also map short names (without prefix)
    clinics?.forEach((c) => {
      const short = c.name.replace("さくら歯科 ", "");
      if (short !== c.name) {
        clinicNameMap.set(short, c.id);
      }
    });

    return parsedData.map((row) => {
      const mapped: Record<string, unknown> = {};
      columnMappings.forEach(({ csvColumn, dentistField }) => {
        if (!dentistField) return;
        let value: unknown = row[csvColumn]?.trim() ?? "";

        if (dentistField === "clinicId") {
          // Try numeric first, then name lookup
          const num = Number(value);
          if (!isNaN(num) && num > 0) {
            value = num;
          } else {
            value = clinicNameMap.get(value as string) ?? null;
          }
        } else if (dentistField === "specialties") {
          // Split semicolon or comma separated
          value = (value as string)
            .split(/[;,、]/)
            .map((s) => s.trim())
            .filter(Boolean);
        }

        mapped[dentistField] = value;
      });
      return mapped;
    });
  };

  const handleImport = () => {
    const mappedRows = buildMappedRows();
    importMutation.mutate(mappedRows);
  };

  // ----- Update single column mapping -----
  const updateMapping = (csvColumn: string, dentistField: string) => {
    setColumnMappings((prev) =>
      prev.map((m) =>
        m.csvColumn === csvColumn ? { ...m, dentistField } : m,
      ),
    );
  };

  // ----- Export filtered dentists -----
  const filteredDentists =
    dentists?.filter((d) => {
      if (exportClinicFilter === "all") return true;
      return d.clinicId === Number(exportClinicFilter);
    }) ?? [];

  const handleExportCSV = () => {
    if (!clinics) return;
    exportToCSV(filteredDentists, clinics);
  };

  const handleExportExcel = () => {
    if (!clinics || !evaluations || !skills) return;
    generateStaffListExcel(filteredDentists, clinics, evaluations, skills);
  };

  // ----- Mapped field count for badge -----
  const mappedCount = columnMappings.filter((m) => m.dentistField).length;
  const requiredFieldsMapped = columnMappings.some(
    (m) => m.dentistField === "employeeId",
  ) &&
    columnMappings.some((m) => m.dentistField === "lastName") &&
    columnMappings.some((m) => m.dentistField === "firstName");

  // Available dentist fields for dropdown (excluding already-mapped ones)
  const availableFields = (currentField: string) => {
    const usedFields = new Set(
      columnMappings
        .filter((m) => m.dentistField && m.dentistField !== currentField)
        .map((m) => m.dentistField),
    );
    return Object.entries(FIELD_LABELS).filter(
      ([field]) => !usedFields.has(field) || field === currentField,
    );
  };

  // ----- Preview rows (first 5) -----
  const previewRows = parsedData.slice(0, 5);

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold">CSV管理</h1>
        <p className="text-sm text-muted-foreground mt-1">
          スタッフデータのインポート・エクスポート
        </p>
      </div>

      <Tabs defaultValue="import" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="import" className="gap-2">
            <Upload className="h-4 w-4" />
            インポート
          </TabsTrigger>
          <TabsTrigger value="export" className="gap-2">
            <Download className="h-4 w-4" />
            エクスポート
          </TabsTrigger>
        </TabsList>

        {/* ==================== IMPORT TAB ==================== */}
        <TabsContent value="import" className="space-y-4 mt-4">
          {/* File selection */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="text-sm font-medium mb-1 block">
                    CSVファイルを選択
                  </label>
                  <Input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    onChange={handleFileSelect}
                    className="cursor-pointer"
                  />
                </div>
                {parsedData.length > 0 && (
                  <Badge variant="secondary" className="mt-5">
                    {parsedData.length}行読み込み済み
                  </Badge>
                )}
              </div>

              {parseError && (
                <div className="flex items-center gap-2 text-destructive text-sm">
                  <AlertTriangle className="h-4 w-4" />
                  {parseError}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Column mapping */}
          {csvHeaders.length > 0 && (
            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">カラムマッピング</h3>
                  <Badge variant={requiredFieldsMapped ? "default" : "destructive"}>
                    {mappedCount}/{csvHeaders.length} マッピング済み
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  CSVの列と歯科医師データのフィールドを対応付けてください。社員番号・姓・名は必須です。
                </p>

                <div className="grid gap-2">
                  {columnMappings.map(({ csvColumn, dentistField }) => (
                    <div
                      key={csvColumn}
                      className="flex items-center gap-3 p-2 rounded-md border bg-muted/30"
                    >
                      <span className="text-sm font-mono min-w-[120px] truncate">
                        {csvColumn}
                      </span>
                      <span className="text-muted-foreground text-sm">→</span>
                      <Select
                        value={dentistField || "__none__"}
                        onValueChange={(val) =>
                          updateMapping(
                            csvColumn,
                            val === "__none__" ? "" : val,
                          )
                        }
                      >
                        <SelectTrigger className="w-[200px]">
                          <SelectValue placeholder="未設定" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">-- 未設定 --</SelectItem>
                          {availableFields(dentistField).map(
                            ([field, label]) => (
                              <SelectItem key={field} value={field}>
                                {label}
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                      {dentistField && (
                        <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Preview table */}
          {previewRows.length > 0 && (
            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="text-sm font-semibold">
                  プレビュー（先頭5行）
                </h3>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">#</TableHead>
                        {csvHeaders.map((header) => {
                          const mapping = columnMappings.find(
                            (m) => m.csvColumn === header,
                          );
                          return (
                            <TableHead key={header}>
                              <div className="space-y-1">
                                <span className="block text-xs font-mono">
                                  {header}
                                </span>
                                {mapping?.dentistField && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] font-normal"
                                  >
                                    {FIELD_LABELS[mapping.dentistField]}
                                  </Badge>
                                )}
                              </div>
                            </TableHead>
                          );
                        })}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewRows.map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="text-muted-foreground text-xs">
                            {idx + 1}
                          </TableCell>
                          {csvHeaders.map((header) => (
                            <TableCell key={header} className="text-sm">
                              {row[header] ?? ""}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {parsedData.length > 5 && (
                  <p className="text-xs text-muted-foreground">
                    ...他 {parsedData.length - 5} 行
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Import button */}
          {parsedData.length > 0 && (
            <div className="flex items-center gap-4">
              <Button
                onClick={handleImport}
                disabled={
                  !requiredFieldsMapped || importMutation.isPending
                }
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                {importMutation.isPending
                  ? "インポート中..."
                  : `インポート（${parsedData.length}件）`}
              </Button>
              {!requiredFieldsMapped && (
                <span className="text-xs text-destructive">
                  社員番号・姓・名のマッピングが必要です
                </span>
              )}
            </div>
          )}

          {/* Import results */}
          {importResult && (
            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="text-sm font-semibold">インポート結果</h3>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="text-sm font-medium">
                      成功: {importResult.imported}件
                    </span>
                  </div>
                  {importResult.failed > 0 && (
                    <div className="flex items-center gap-2">
                      <XCircle className="h-5 w-5 text-destructive" />
                      <span className="text-sm font-medium">
                        失敗: {importResult.failed}件
                      </span>
                    </div>
                  )}
                </div>

                {importResult.results.some((r) => r.error) && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-destructive">
                      エラー詳細:
                    </p>
                    {importResult.results
                      .filter((r) => r.error)
                      .map((r, idx) => (
                        <p key={idx} className="text-xs text-muted-foreground">
                          行 {r.row}: {r.error}
                        </p>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Import mutation error */}
          {importMutation.isError && (
            <div className="flex items-center gap-2 text-destructive text-sm">
              <XCircle className="h-4 w-4" />
              インポートに失敗しました:{" "}
              {importMutation.error?.message ?? "不明なエラー"}
            </div>
          )}
        </TabsContent>

        {/* ==================== EXPORT TAB ==================== */}
        <TabsContent value="export" className="space-y-4 mt-4">
          {/* Filter */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <h3 className="text-sm font-semibold">エクスポート設定</h3>

              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    拠点で絞り込み
                  </label>
                  <Select
                    value={exportClinicFilter}
                    onValueChange={setExportClinicFilter}
                  >
                    <SelectTrigger className="w-[240px]">
                      <SelectValue placeholder="拠点を選択" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全拠点</SelectItem>
                      {clinics?.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Badge variant="secondary">
                  {filteredDentists.length}名対象
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Export buttons */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="hover:border-primary/50 transition-colors">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                    <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold">CSV出力</h4>
                    <p className="text-xs text-muted-foreground">
                      基本情報をCSV形式でダウンロード
                    </p>
                  </div>
                </div>
                <Button
                  onClick={handleExportCSV}
                  disabled={filteredDentists.length === 0 || clinicsLoading}
                  variant="outline"
                  className="w-full gap-2"
                >
                  <FileText className="h-4 w-4" />
                  CSV出力
                </Button>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/50 transition-colors">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                    <FileSpreadsheet className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold">Excel出力</h4>
                    <p className="text-xs text-muted-foreground">
                      評価・スキル付きの詳細一覧をExcelで出力
                    </p>
                  </div>
                </div>
                <Button
                  onClick={handleExportExcel}
                  disabled={filteredDentists.length === 0 || clinicsLoading}
                  variant="outline"
                  className="w-full gap-2"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Excel出力
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Current data summary */}
          {dentistsLoading ? (
            <Card>
              <CardContent className="p-6 space-y-3">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-6 space-y-3">
                <h3 className="text-sm font-semibold">現在の登録データ</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="text-center p-3 rounded-lg bg-muted/50">
                    <p className="text-2xl font-bold">
                      {dentists?.length ?? 0}
                    </p>
                    <p className="text-xs text-muted-foreground">医師数</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/50">
                    <p className="text-2xl font-bold">
                      {clinics?.length ?? 0}
                    </p>
                    <p className="text-xs text-muted-foreground">拠点数</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/50">
                    <p className="text-2xl font-bold">
                      {evaluations?.length ?? 0}
                    </p>
                    <p className="text-xs text-muted-foreground">評価数</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/50">
                    <p className="text-2xl font-bold">
                      {skills?.length ?? 0}
                    </p>
                    <p className="text-xs text-muted-foreground">スキル数</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
