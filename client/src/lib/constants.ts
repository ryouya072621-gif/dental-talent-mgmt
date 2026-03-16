export const avatarColors = [
  "bg-teal-500", "bg-blue-500", "bg-purple-500", "bg-rose-500",
  "bg-amber-500", "bg-emerald-500", "bg-indigo-500", "bg-orange-500",
];

export const rankOrder = ["S", "A", "B", "C", "D"] as const;

export const rankColors: Record<string, string> = {
  S: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  A: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  B: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  C: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  D: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

export const rankBgColors: Record<string, string> = {
  S: "bg-amber-100 dark:bg-amber-900/30 border-amber-300 dark:border-amber-600",
  A: "bg-blue-100 dark:bg-blue-900/30 border-blue-300 dark:border-blue-600",
  B: "bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-600",
  C: "bg-orange-100 dark:bg-orange-900/30 border-orange-300 dark:border-orange-600",
  D: "bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-600",
};

export const rankTextColors: Record<string, string> = {
  S: "text-amber-700 dark:text-amber-300",
  A: "text-blue-700 dark:text-blue-300",
  B: "text-green-700 dark:text-green-300",
  C: "text-orange-700 dark:text-orange-300",
  D: "text-red-700 dark:text-red-300",
};

export const positionColors: Record<string, string> = {
  "理事長": "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  "院長": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  "副院長": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  "勤務医": "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  "研修医": "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-300",
};

export const positions = ["理事長", "院長", "副院長", "勤務医", "研修医"] as const;
export const employmentTypes = ["常勤", "非常勤"] as const;
export const specialties = [
  "一般歯科", "矯正歯科", "口腔外科", "インプラント", "審美歯科",
  "小児歯科", "歯周病", "歯内療法", "予防歯科", "ホワイトニング", "経営",
] as const;

export const shuffleFaceAxisOptions = [
  { value: "clinic", label: "拠点" },
  { value: "position", label: "役職" },
  { value: "rank", label: "評価ランク" },
  { value: "specialty", label: "専門分野" },
  { value: "employmentType", label: "勤務形態" },
] as const;

export const labelOptions = [
  { value: "name", label: "氏名" },
  { value: "position", label: "役職" },
  { value: "score", label: "評価スコア" },
  { value: "clinic", label: "拠点名" },
  { value: "employeeId", label: "社員番号" },
] as const;
