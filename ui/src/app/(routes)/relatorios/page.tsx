'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IApiPagination } from '@/types/api';
import {
  DynamicFieldOption,
  DynamicFieldTypeEnum,
} from '@/types/api/dynamicFieldTabs';
import { IModule, IModuleDynamicFieldValue } from '@/types/api/module';
import { WorkflowGroup } from '@/types/api/workflowGroups';
import {
  formatModuleNumber,
  formatWorkflowPositionCode,
  getModuleList,
} from '@/utils/module';
import {
  EqualizerOutlined,
  ExpandMore,
  FileDownloadOutlined,
  FilterAltOutlined,
} from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  FormControlLabel,
  InputLabel,
  FormControl,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  SelectChangeEvent,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { BarChart } from '@mui/x-charts';

// ─── Types ────────────────────────────────────────────────────────────────────

type ModuleType = 'analysis' | 'contracts';
type ExportFormat = 'pdf' | 'csv' | 'xls';
type ReportMode = 'list' | 'productivity' | 'productivity_monthly' | 'stage_summary';

interface StageOption {
  id: number;
  name: string;
  code: string;
}

interface ChartDataItem {
  analyst: string;
  year: number;
  month: number;
  count: number;
  completed: number;
  overdue: number;
}

// ─── Standard fields ─────────────────────────────────────────────────────────

const STANDARD_FIELDS = [
  { key: 'number', label: 'Número' },
  { key: 'created_at', label: 'Data de criação' },
  { key: 'updated_at', label: 'Última atualização' },
  { key: 'creator', label: 'Criado por' },
  { key: 'current_group', label: 'Grupo' },
  { key: 'current_stage', label: 'Etapa' },
  { key: 'current_progress_percent', label: 'Progresso (%)' },
  { key: 'current_deadline_at', label: 'Prazo (data)' },
  { key: 'current_deadline_days', label: 'Prazo restante (dias)' },
  { key: 'current_time_elapsed_days', label: 'Dias decorridos' },
  { key: 'current_reason', label: 'Motivo da etapa atual' },
  { key: 'responsible_users', label: 'Responsáveis' },
  { key: 'customers', label: '1º Proponente' },
  { key: 'customer_cpf', label: 'CPF 1º Proponente' },
  { key: 'second_customer', label: '2º Proponente' },
  { key: 'second_customer_cpf', label: 'CPF 2º Proponente' },
  { key: 'company_partners', label: 'Parceiros / Vendedores' },
  { key: 'company_partners_contacts', label: 'Contatos dos Parceiros' },
] as const;

type StandardFieldKey = (typeof STANDARD_FIELDS)[number]['key'];

// ─── Formatters ──────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('pt-BR');
}

function formatCurrencyValue(value: string): string {
  const num = parseFloat(value);
  return isNaN(num)
    ? value
    : new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(num);
}

function getFieldId(field: IModuleDynamicFieldValue['field']): number {
  return typeof field === 'number' ? field : (field as { id: number }).id;
}

function getStandardValue(item: IModule, key: StandardFieldKey): string {
  switch (key) {
    case 'number':
      return formatModuleNumber(item.number);
    case 'created_at':
      return formatDate(item.created_at);
    case 'updated_at':
      return formatDate(item.updated_at);
    case 'creator':
      return item.creator || '-';
    case 'current_group':
      return item.current_group?.name ?? '-';
    case 'current_stage':
      return item.current_stage?.name ?? '-';
    case 'current_progress_percent':
      return item.current_progress_percent
        ? `${item.current_progress_percent}%`
        : '-';
    case 'current_deadline_at':
      return item.current_deadline_at
        ? formatDate(item.current_deadline_at)
        : '-';
    case 'current_deadline_days':
      return item.current_deadline_days != null
        ? String(item.current_deadline_days)
        : '-';
    case 'current_time_elapsed_days':
      return item.current_time_elapsed_days != null
        ? String(item.current_time_elapsed_days)
        : '-';
    case 'current_reason':
      return item.current_reason || '-';
    case 'responsible_users':
      return item.responsible_users.map((u) => u.name).join(', ') || '-';
    case 'customers':
      return item.customers[0]?.name ?? '-';
    case 'customer_cpf':
      return item.customers[0]?.cpf || '-';
    case 'second_customer':
      return item.customers[1]?.name ?? '-';
    case 'second_customer_cpf':
      return item.customers[1]?.cpf || '-';
    case 'company_partners':
      return item.company_partners.map((p) => p.name).join(', ') || '-';
    case 'company_partners_contacts':
      return (
        item.company_partners
          .flatMap((p) => p.responsible_contacts.map((c) => c.name))
          .join(', ') || '-'
      );
    default:
      return '-';
  }
}

function getDynamicValue(
  item: IModule,
  fieldId: number,
  field: DynamicFieldOption,
): string {
  const dv = item.dynamic_values.find((v) => getFieldId(v.field) === fieldId);
  if (!dv?.value) return '-';
  switch (field.type) {
    case DynamicFieldTypeEnum.Currency:
      return formatCurrencyValue(dv.value);
    case DynamicFieldTypeEnum.Boolean:
    case DynamicFieldTypeEnum.Checkbox:
      return dv.value === 'true' ? 'Sim' : 'Não';
    case DynamicFieldTypeEnum.Date:
    case DynamicFieldTypeEnum.Datetime:
      return formatDate(dv.value);
    default:
      return dv.value;
  }
}

// ─── Data fetching ────────────────────────────────────────────────────────────

async function fetchAllModules(
  moduleType: ModuleType,
  filters: Record<string, string>,
): Promise<IModule[]> {
  const all: IModule[] = [];
  let page = 1;
  while (true) {
    const [result, error] = await getModuleList(
      { ...filters, page: String(page), page_size: '100' },
      { module: moduleType },
    );
    if (error || !result) break;
    all.push(...(result.results as IModule[]));
    if (!result.next) break;
    page++;
  }
  return all;
}

// ─── Client-side post-filter ──────────────────────────────────────────────────

function applyClientFilters(
  items: IModule[],
  fStatus: string[],
  fProgressMin: string,
  fProgressMax: string,
  fSecondCustomerName: string,
  fSecondCustomerCpf: string,
): IModule[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let result = items;

  if (fSecondCustomerName) {
    const term = fSecondCustomerName.toLowerCase();
    result = result.filter((item) =>
      (item.customers[1]?.name ?? '').toLowerCase().includes(term),
    );
  }

  if (fSecondCustomerCpf) {
    const cpf = fSecondCustomerCpf.replace(/\D/g, '');
    if (cpf) {
      result = result.filter((item) =>
        (item.customers[1]?.cpf ?? '').replace(/\D/g, '').includes(cpf),
      );
    }
  }

  if (fStatus.length > 0) {
    result = result.filter((item) => {
      const prog = parseFloat(item.current_progress_percent ?? '0');
      const isCompleted = prog >= 100;
      const deadline = item.current_deadline_at
        ? new Date(item.current_deadline_at)
        : null;
      const isOverdue =
        deadline !== null && !isCompleted && deadline < today;

      return fStatus.some((s) => {
        if (s === 'in_progress') return !isCompleted && !isOverdue;
        if (s === 'completed') return isCompleted;
        if (s === 'overdue') return isOverdue;
        if (s === 'no_deadline') return deadline === null;
        return false;
      });
    });
  }

  const min = fProgressMin !== '' ? parseFloat(fProgressMin) : NaN;
  const max = fProgressMax !== '' ? parseFloat(fProgressMax) : NaN;

  if (!isNaN(min)) {
    result = result.filter(
      (item) => parseFloat(item.current_progress_percent ?? '0') >= min,
    );
  }
  if (!isNaN(max)) {
    result = result.filter(
      (item) => parseFloat(item.current_progress_percent ?? '0') <= max,
    );
  }

  return result;
}

function computeChartData(items: IModule[]): ChartDataItem[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const map = new Map<string, ChartDataItem>();

  for (const item of items) {
    const prog = parseFloat(item.current_progress_percent ?? '0');
    const isCompleted = prog >= 100;
    const deadline = item.current_deadline_at
      ? new Date(item.current_deadline_at)
      : null;
    const isOverdue = deadline !== null && !isCompleted && deadline < today;
    const d = new Date(item.created_at);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;

    const users =
      item.responsible_users.length > 0
        ? item.responsible_users
        : [{ name: 'Sem responsável' }];

    for (const user of users) {
      const key = `${user.name}||${year}-${String(month).padStart(2, '0')}`;
      if (!map.has(key))
        map.set(key, { analyst: user.name, year, month, count: 0, completed: 0, overdue: 0 });
      const e = map.get(key)!;
      e.count++;
      if (isCompleted) e.completed++;
      if (isOverdue) e.overdue++;
    }
  }

  return [...map.values()].sort((a, b) => {
    const nc = a.analyst.localeCompare(b.analyst, 'pt-BR');
    if (nc !== 0) return nc;
    if (a.year !== b.year) return a.year - b.year;
    return a.month - b.month;
  });
}

// ─── Table builders ───────────────────────────────────────────────────────────

function buildListTable(
  items: IModule[],
  selectedStandard: StandardFieldKey[],
  selectedDynamicIds: number[],
  dynamicFields: DynamicFieldOption[],
): { headers: string[]; rows: string[][] } {
  const stdFields = STANDARD_FIELDS.filter((f) =>
    selectedStandard.includes(f.key),
  );
  const dynFields = dynamicFields.filter((f) =>
    selectedDynamicIds.includes(f.id),
  );
  const headers = [
    ...stdFields.map((f) => f.label),
    ...dynFields.map((f) => f.name),
  ];
  const rows = items.map((item) => [
    ...stdFields.map((f) => getStandardValue(item, f.key)),
    ...dynFields.map((f) => getDynamicValue(item, f.id, f)),
  ]);
  return { headers, rows };
}

function buildProductivityTable(items: IModule[]): {
  headers: string[];
  rows: string[][];
} {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const map = new Map<
    string,
    {
      count: number;
      prog: number;
      days: number;
      completed: number;
      overdue: number;
      withDeadline: number;
      onTime: number;
    }
  >();

  for (const item of items) {
    const prog = parseFloat(item.current_progress_percent ?? '0');
    const isCompleted = prog >= 100;
    const deadline = item.current_deadline_at ? new Date(item.current_deadline_at) : null;
    const isOverdue = deadline !== null && !isCompleted && deadline < today;
    const hasDeadline = deadline !== null;

    const users =
      item.responsible_users.length > 0
        ? item.responsible_users
        : [{ name: 'Sem responsável' }];
    for (const user of users) {
      if (!map.has(user.name))
        map.set(user.name, {
          count: 0,
          prog: 0,
          days: 0,
          completed: 0,
          overdue: 0,
          withDeadline: 0,
          onTime: 0,
        });
      const e = map.get(user.name)!;
      e.count++;
      e.prog += prog;
      e.days += item.current_time_elapsed_days ?? 0;
      if (isCompleted) e.completed++;
      if (isOverdue) e.overdue++;
      if (hasDeadline) {
        e.withDeadline++;
        if (!isOverdue) e.onTime++;
      }
    }
  }

  const entries = [...map.entries()].sort((a, b) => b[1].count - a[1].count);
  const headers = [
    'Responsável',
    'Total',
    'Progresso médio',
    'Dias médios',
    'Concluídos',
    'Taxa de conclusão',
    'Em atraso',
    'Taxa de SLA',
  ];
  const rows = entries.map(([name, d]) => {
    const sla =
      d.withDeadline > 0
        ? `${((d.onTime / d.withDeadline) * 100).toFixed(1)}%`
        : '-';
    return [
      name,
      String(d.count),
      `${(d.prog / d.count).toFixed(1)}%`,
      `${(d.days / d.count).toFixed(1)}`,
      String(d.completed),
      `${((d.completed / d.count) * 100).toFixed(1)}%`,
      String(d.overdue),
      sla,
    ];
  });
  return { headers, rows };
}

const MONTH_NAMES = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

function buildProductivityMonthlyTable(items: IModule[]): {
  headers: string[];
  rows: string[][];
} {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  type Entry = {
    analyst: string;
    year: number;
    month: number;
    count: number;
    prog: number;
    days: number;
    completed: number;
    overdue: number;
    withDeadline: number;
    onTime: number;
  };

  const map = new Map<string, Entry>();

  for (const item of items) {
    const prog = parseFloat(item.current_progress_percent ?? '0');
    const isCompleted = prog >= 100;
    const deadline = item.current_deadline_at
      ? new Date(item.current_deadline_at)
      : null;
    const isOverdue = deadline !== null && !isCompleted && deadline < today;

    const createdAt = new Date(item.created_at);
    const year = createdAt.getFullYear();
    const month = createdAt.getMonth() + 1;

    const users =
      item.responsible_users.length > 0
        ? item.responsible_users
        : [{ name: 'Sem responsável' }];

    for (const user of users) {
      const key = `${user.name}||${year}-${String(month).padStart(2, '0')}`;
      if (!map.has(key)) {
        map.set(key, {
          analyst: user.name,
          year,
          month,
          count: 0,
          prog: 0,
          days: 0,
          completed: 0,
          overdue: 0,
          withDeadline: 0,
          onTime: 0,
        });
      }
      const e = map.get(key)!;
      e.count++;
      e.prog += prog;
      e.days += item.current_time_elapsed_days ?? 0;
      if (isCompleted) e.completed++;
      if (isOverdue) e.overdue++;
      if (deadline !== null) {
        e.withDeadline++;
        if (!isOverdue) e.onTime++;
      }
    }
  }

  const entries = [...map.values()].sort((a, b) => {
    const nameCompare = a.analyst.localeCompare(b.analyst, 'pt-BR');
    if (nameCompare !== 0) return nameCompare;
    if (a.year !== b.year) return a.year - b.year;
    return a.month - b.month;
  });

  const headers = [
    'Responsável',
    'Mês/Ano',
    'Total',
    'Progresso médio',
    'Dias médios',
    'Concluídos',
    'Taxa de conclusão',
    'Em atraso',
    'Taxa de SLA',
  ];

  const rows = entries.map((d) => {
    const sla =
      d.withDeadline > 0
        ? `${((d.onTime / d.withDeadline) * 100).toFixed(1)}%`
        : '-';
    return [
      d.analyst,
      `${MONTH_NAMES[d.month - 1]}/${String(d.year).slice(2)}`,
      String(d.count),
      `${(d.prog / d.count).toFixed(1)}%`,
      `${(d.days / d.count).toFixed(1)}`,
      String(d.completed),
      `${((d.completed / d.count) * 100).toFixed(1)}%`,
      String(d.overdue),
      sla,
    ];
  });

  return { headers, rows };
}

function buildStageSummaryTable(items: IModule[]): {
  headers: string[];
  rows: string[][];
} {
  const map = new Map<
    string,
    { group: string; stage: string; count: number; prog: number; days: number }
  >();

  for (const item of items) {
    const stage = item.current_stage?.name ?? 'Sem etapa';
    const group = item.current_group?.name ?? '-';
    const key = `${group}||${stage}`;
    if (!map.has(key)) map.set(key, { group, stage, count: 0, prog: 0, days: 0 });
    const e = map.get(key)!;
    e.count++;
    e.prog += parseFloat(item.current_progress_percent ?? '0');
    e.days += item.current_time_elapsed_days ?? 0;
  }

  const entries = [...map.entries()].sort((a, b) => b[1].count - a[1].count);
  const headers = ['Grupo', 'Etapa', 'Total', 'Progresso médio', 'Dias médios'];
  const rows = entries.map(([, d]) => [
    d.group,
    d.stage,
    String(d.count),
    `${d.count > 0 ? (d.prog / d.count).toFixed(1) : 0}%`,
    `${d.count > 0 ? (d.days / d.count).toFixed(1) : 0}`,
  ]);
  return { headers, rows };
}

// ─── Export generators ────────────────────────────────────────────────────────

async function exportPDF(
  headers: string[],
  rows: string[][],
  title: string,
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFontSize(14);
  doc.text(title, 14, 15);
  doc.setFontSize(9);
  doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 22);
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: 28,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [25, 118, 210] },
    alternateRowStyles: { fillColor: [245, 245, 245] },
  });
  doc.save(
    `relatorio-${new Date().toISOString().slice(0, 10)}.pdf`,
  );
}

function exportCSV(headers: string[], rows: string[][], filename: string): void {
  const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((r) => r.map(escape).join(';')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function exportXLS(
  headers: string[],
  rows: string[][],
  filename: string,
): Promise<void> {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Relatório');
  XLSX.writeFile(wb, filename);
}

// ─── Filter section component ─────────────────────────────────────────────────

const FilterSection = ({
  label,
  defaultExpanded = false,
  children,
}: {
  label: string;
  defaultExpanded?: boolean;
  children: React.ReactNode;
}) => (
  <Accordion
    defaultExpanded={defaultExpanded}
    elevation={0}
    disableGutters
    sx={{
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: '8px !important',
      '&:before': { display: 'none' },
      '& + &': { mt: 1 },
    }}
  >
    <AccordionSummary
      expandIcon={<ExpandMore color="primary" />}
      sx={{
        flexDirection: 'row-reverse',
        gap: 1,
        minHeight: 44,
        '.MuiAccordionSummary-content': { my: '10px' },
      }}
    >
      <Typography variant="body2" fontWeight={500}>
        {label}
      </Typography>
    </AccordionSummary>
    <AccordionDetails sx={{ pt: 0, pb: 2, px: 2 }}>{children}</AccordionDetails>
  </Accordion>
);

// ─── Page ─────────────────────────────────────────────────────────────────────

const ReportsPage = () => {
  const { t } = useTranslation();

  // ── Module & mode ──────────────────────────────────────────────────────────
  const [moduleType, setModuleType] = useState<ModuleType>('analysis');
  const [reportMode, setReportMode] = useState<ReportMode>('list');
  const [format, setFormat] = useState<ExportFormat>('pdf');

  // ── Selected fields ────────────────────────────────────────────────────────
  const OPT_IN_STANDARD_FIELDS: StandardFieldKey[] = [
    'updated_at',
    'current_deadline_days',
    'current_reason',
    'second_customer',
    'second_customer_cpf',
    'company_partners',
    'company_partners_contacts',
  ];

  const [selectedStandard, setSelectedStandard] = useState<StandardFieldKey[]>(
    STANDARD_FIELDS.filter((f) => !OPT_IN_STANDARD_FIELDS.includes(f.key)).map(
      (f) => f.key,
    ),
  );
  const [selectedDynamicIds, setSelectedDynamicIds] = useState<number[]>([]);

  // ── Filters ────────────────────────────────────────────────────────────────
  const [fNumber, setFNumber] = useState('');
  const [fSearch, setFSearch] = useState('');
  const [fCreatedFrom, setFCreatedFrom] = useState('');
  const [fCreatedTo, setFCreatedTo] = useState('');
  const [fCurrentStages, setFCurrentStages] = useState<string[]>([]);
  const [fFromStage, setFFromStage] = useState<StageOption | null>(null);
  const [fToStage, setFToStage] = useState<StageOption | null>(null);
  const [fEvoFrom, setFEvoFrom] = useState('');
  const [fEvoTo, setFEvoTo] = useState('');
  const [fResponsible, setFResponsible] = useState('');
  const [fCustomerName, setFCustomerName] = useState('');
  const [fCustomerCpf, setFCustomerCpf] = useState('');
  const [fSecondCustomerName, setFSecondCustomerName] = useState('');
  const [fSecondCustomerCpf, setFSecondCustomerCpf] = useState('');
  const [fPartnerName, setFPartnerName] = useState('');
  const [fCity, setFCity] = useState('');
  // client-side post-filters
  const [fStatus, setFStatus] = useState<string[]>([]);
  const [fProgressMin, setFProgressMin] = useState('');
  const [fProgressMax, setFProgressMax] = useState('');

  // ── Remote data ────────────────────────────────────────────────────────────
  const [dynamicFields, setDynamicFields] = useState<DynamicFieldOption[]>([]);
  const [workflowGroups, setWorkflowGroups] = useState<WorkflowGroup[]>([]);
  const [isLoadingFields, setIsLoadingFields] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // ── Chart ──────────────────────────────────────────────────────────────────
  const [chartItems, setChartItems] = useState<IModule[] | null>(null);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [chartMetric, setChartMetric] = useState<'count' | 'completed' | 'overdue'>('count');

  useEffect(() => {
    setSelectedDynamicIds([]);
    setFCurrentStages([]);
    setFFromStage(null);
    setFToStage(null);
    setChartItems(null);
    setIsLoadingFields(true);

    Promise.all([
      api.get<IApiPagination<DynamicFieldOption> | DynamicFieldOption[]>(
        `/api/dynamic_fields/?module=${moduleType}&page_size=200`,
      ),
      api.get<WorkflowGroup[]>(`/api/workflow_groups/?module=${moduleType}`),
    ])
      .then(([fieldsRes, groupsRes]) => {
        const raw = fieldsRes.data;
        setDynamicFields(
          Array.isArray(raw)
            ? raw
            : ((raw as IApiPagination<DynamicFieldOption>).results ?? []),
        );
        setWorkflowGroups(
          Array.isArray(groupsRes.data) ? groupsRes.data : [],
        );
      })
      .catch(() => Toast('error', t('Erro ao carregar campos')))
      .finally(() => setIsLoadingFields(false));
  }, [moduleType, t]);

  const stageOptions: StageOption[] = workflowGroups.flatMap((g) =>
    g.stages.map((s) => ({
      id: s.id,
      name: s.name,
      code: formatWorkflowPositionCode(g.position, s.position),
    })),
  );

  // ── Helpers ────────────────────────────────────────────────────────────────
  const toggleStandard = (key: StandardFieldKey) =>
    setSelectedStandard((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );

  const toggleDynamic = (id: number) =>
    setSelectedDynamicIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );

  const countActiveFilters = [
    fNumber,
    fSearch,
    fCreatedFrom,
    fCreatedTo,
    fCurrentStages.length > 0,
    fFromStage,
    fToStage,
    fEvoFrom,
    fEvoTo,
    fResponsible,
    fCustomerName,
    fCustomerCpf,
    fSecondCustomerName,
    fSecondCustomerCpf,
    fPartnerName,
    fCity,
    fStatus.length > 0,
    fProgressMin,
    fProgressMax,
  ].filter(Boolean).length;

  // ── Shared filter builder ──────────────────────────────────────────────────
  const buildApiFilters = (): Record<string, string> => {
    const f: Record<string, string> = {};
    if (fNumber) f.number = fNumber.replace(/^0+/, '') || '0';
    if (fSearch) f.search = fSearch;
    if (fCreatedFrom) f.created_at__gte = fCreatedFrom;
    if (fCreatedTo) f.created_at__lte = fCreatedTo;
    if (fCurrentStages.length) f.current_stage = fCurrentStages.join(',');
    if (fFromStage) f.latest_evolution__from_stage = String(fFromStage.id);
    if (fToStage) f.latest_evolution__to_stage = String(fToStage.id);
    if (fEvoFrom) f.latest_evolution__created_at__gte = fEvoFrom;
    if (fEvoTo) f.latest_evolution__created_at__lte = fEvoTo;
    if (fResponsible) f.responsible_user__name = fResponsible;
    if (fCustomerName) f.customer__name = fCustomerName;
    if (fCustomerCpf) f.customer__cpf = fCustomerCpf.replace(/\D/g, '');
    if (fPartnerName) f.company_partner__name = fPartnerName;
    if (fCity && !fSearch) f.search = fCity;
    return f;
  };

  // ── Export ─────────────────────────────────────────────────────────────────
  const handleExport = async () => {
    if (
      reportMode === 'list' &&
      selectedStandard.length === 0 &&
      selectedDynamicIds.length === 0
    ) {
      Toast('warning', t('Selecione ao menos um campo para exportar'));
      return;
    }

    setIsExporting(true);
    try {
      const rawItems = await fetchAllModules(moduleType, buildApiFilters());
      const items = applyClientFilters(rawItems, fStatus, fProgressMin, fProgressMax, fSecondCustomerName, fSecondCustomerCpf);

      if (items.length === 0) {
        Toast('info', t('Nenhum registro encontrado com os filtros selecionados'));
        return;
      }

      const moduleLabel =
        moduleType === 'analysis' ? 'Análises' : 'Contratos';
      const modeLabel: Record<ReportMode, string> = {
        list: 'Listagem',
        productivity: 'Produtividade',
        productivity_monthly: 'Produtividade Mensal',
        stage_summary: 'Resumo por Etapa',
      };
      const title = `Relatório de ${moduleLabel} — ${modeLabel[reportMode]}`;
      const filename = `relatorio-${moduleType}-${reportMode}-${new Date().toISOString().slice(0, 10)}`;

      let headers: string[] = [];
      let rows: string[][] = [];

      if (reportMode === 'list') {
        ({ headers, rows } = buildListTable(
          items,
          selectedStandard,
          selectedDynamicIds,
          dynamicFields,
        ));
      } else if (reportMode === 'productivity') {
        ({ headers, rows } = buildProductivityTable(items));
      } else if (reportMode === 'productivity_monthly') {
        ({ headers, rows } = buildProductivityMonthlyTable(items));
      } else {
        ({ headers, rows } = buildStageSummaryTable(items));
      }

      if (format === 'pdf') await exportPDF(headers, rows, title);
      else if (format === 'csv') exportCSV(headers, rows, `${filename}.csv`);
      else await exportXLS(headers, rows, `${filename}.xlsx`);

      Toast('success', t('Relatório gerado com sucesso!'));
    } catch {
      Toast('error', t('Erro ao gerar relatório, tente novamente'));
    } finally {
      setIsExporting(false);
    }
  };

  // ── Load chart ────────────────────────────────────────────────────────────
  const handleLoadChart = async () => {
    setIsLoadingChart(true);
    try {
      const rawItems = await fetchAllModules(moduleType, buildApiFilters());
      setChartItems(applyClientFilters(rawItems, fStatus, fProgressMin, fProgressMax, fSecondCustomerName, fSecondCustomerCpf));
    } catch {
      Toast('error', t('Erro ao carregar dados do gráfico'));
    } finally {
      setIsLoadingChart(false);
    }
  };

  // ── Chart derived data ─────────────────────────────────────────────────────
  const chartData = useMemo(
    () => (chartItems ? computeChartData(chartItems) : []),
    [chartItems],
  );

  const chartMonthKeys = useMemo(
    () =>
      [
        ...new Set(
          chartData.map((d) => `${d.year}-${String(d.month).padStart(2, '0')}`),
        ),
      ].sort(),
    [chartData],
  );

  const chartMonthLabels = useMemo(
    () =>
      chartMonthKeys.map((ym) => {
        const [y, m] = ym.split('-');
        return `${MONTH_NAMES[parseInt(m) - 1]}/${y.slice(2)}`;
      }),
    [chartMonthKeys],
  );

  const chartAnalysts = useMemo(
    () =>
      [...new Set(chartData.map((d) => d.analyst))].sort((a, b) =>
        a.localeCompare(b, 'pt-BR'),
      ),
    [chartData],
  );

  const chartSeries = useMemo(
    () =>
      chartAnalysts.map((analyst) => ({
        label: analyst,
        data: chartMonthKeys.map((mk) => {
          const [y, m] = mk.split('-');
          const entry = chartData.find(
            (d) =>
              d.analyst === analyst &&
              d.year === parseInt(y) &&
              d.month === parseInt(m),
          );
          return entry ? entry[chartMetric] : 0;
        }),
      })),
    [chartAnalysts, chartMonthKeys, chartData, chartMetric],
  );

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ width: '100%', height: '100%', overflowY: 'auto', scrollbarWidth: 'thin' }}>
      <Box
        sx={{ display: 'flex', flexDirection: 'column', gap: 3, p: { xs: 2, md: 3 }, pb: 5 }}
      >
        <BreadCrumbsHeader title={t('Relatórios')} />

        {/* ── Módulo ─────────────────────────────────────────────────────── */}
        <Card variant="outlined">
          <CardContent sx={{ pb: '16px !important' }}>
            <Typography variant="subtitle2" color="primary" gutterBottom>
              {t('Módulo')}
            </Typography>
            <ToggleButtonGroup
              exclusive
              value={moduleType}
              onChange={(_, val: ModuleType | null) =>
                val && setModuleType(val)
              }
              size="small"
            >
              <ToggleButton value="analysis">{t('Análises')}</ToggleButton>
              <ToggleButton value="contracts">{t('Contratos')}</ToggleButton>
            </ToggleButtonGroup>
          </CardContent>
        </Card>

        {/* ── Filtros ────────────────────────────────────────────────────── */}
        <Card variant="outlined">
          <CardContent sx={{ pb: '16px !important' }}>
            <Box display="flex" alignItems="center" gap={1} mb={2}>
              <FilterAltOutlined fontSize="small" color="primary" />
              <Typography variant="subtitle2" color="primary">
                {t('Filtros')}
              </Typography>
              {countActiveFilters > 0 && (
                <Chip
                  label={countActiveFilters}
                  size="small"
                  color="primary"
                  sx={{ height: 20, fontSize: 11 }}
                />
              )}
            </Box>

            {/* Geral */}
            <FilterSection label={t('Geral')} defaultExpanded>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('Número')}
                    fullWidth
                    size="small"
                    value={fNumber}
                    onChange={(e) => setFNumber(e.target.value)}
                    placeholder="0000000001"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('Busca geral')}
                    fullWidth
                    size="small"
                    value={fSearch}
                    onChange={(e) => setFSearch(e.target.value)}
                    placeholder={t('Nome, CPF, parceiro, etapa...')}
                  />
                </Grid>
              </Grid>
            </FilterSection>

            {/* Datas de criação */}
            <FilterSection label={t('Datas de criação')}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('Criado a partir de')}
                    type="date"
                    fullWidth
                    size="small"
                    value={fCreatedFrom}
                    onChange={(e) => setFCreatedFrom(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('Criado até')}
                    type="date"
                    fullWidth
                    size="small"
                    value={fCreatedTo}
                    onChange={(e) => setFCreatedTo(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
              </Grid>
            </FilterSection>

            {/* Etapas */}
            <FilterSection label={t('Etapas')}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="current-stages-label">
                      {t('Etapa atual (uma ou mais)')}
                    </InputLabel>
                    <Select
                      labelId="current-stages-label"
                      multiple
                      value={fCurrentStages}
                      label={t('Etapa atual (uma ou mais)')}
                      onChange={(e: SelectChangeEvent<string[]>) =>
                        setFCurrentStages(
                          typeof e.target.value === 'string'
                            ? [e.target.value]
                            : e.target.value,
                        )
                      }
                      renderValue={(selected) =>
                        stageOptions
                          .filter((s) => selected.includes(String(s.id)))
                          .map((s) => s.name)
                          .join(', ') || t('Selecione')
                      }
                    >
                      {stageOptions.length === 0 && (
                        <MenuItem disabled>{t('Nenhuma etapa')}</MenuItem>
                      )}
                      {stageOptions.map((s) => (
                        <MenuItem key={s.id} value={String(s.id)}>
                          <Checkbox
                            size="small"
                            checked={fCurrentStages.includes(String(s.id))}
                            sx={{ py: 0 }}
                          />
                          {s.code} — {s.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Autocomplete
                    size="small"
                    options={stageOptions}
                    value={fFromStage}
                    onChange={(_, val) => setFFromStage(val)}
                    getOptionLabel={(o) => `${o.code} — ${o.name}`}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    noOptionsText={t('Nenhuma etapa')}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label={t('Última evolução: saiu da etapa')}
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Autocomplete
                    size="small"
                    options={stageOptions}
                    value={fToStage}
                    onChange={(_, val) => setFToStage(val)}
                    getOptionLabel={(o) => `${o.code} — ${o.name}`}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    noOptionsText={t('Nenhuma etapa')}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label={t('Última evolução: entrou na etapa')}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </FilterSection>

            {/* Datas de evolução */}
            <FilterSection label={t('Datas de evolução')}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('Última evolução a partir de')}
                    type="date"
                    fullWidth
                    size="small"
                    value={fEvoFrom}
                    onChange={(e) => setFEvoFrom(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('Última evolução até')}
                    type="date"
                    fullWidth
                    size="small"
                    value={fEvoTo}
                    onChange={(e) => setFEvoTo(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
              </Grid>
            </FilterSection>

            {/* Responsável */}
            <FilterSection label={t('Responsável')}>
              <TextField
                label={t('Nome do responsável')}
                fullWidth
                size="small"
                value={fResponsible}
                onChange={(e) => setFResponsible(e.target.value)}
              />
            </FilterSection>

            {/* Cliente */}
            <FilterSection label={t('Cliente / Proponentes / Vendedor')}>
              <Grid container spacing={2}>
                {/* Primeiro proponente */}
                <Grid size={{ xs: 12 }}>
                  <Typography variant="caption" color="text.secondary">
                    {t('1º proponente')}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('Nome')}
                    fullWidth
                    size="small"
                    value={fCustomerName}
                    onChange={(e) => setFCustomerName(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('CPF')}
                    fullWidth
                    size="small"
                    value={fCustomerCpf}
                    onChange={(e) => setFCustomerCpf(e.target.value)}
                    placeholder="000.000.000-00"
                  />
                </Grid>

                {/* Segundo proponente */}
                <Grid size={{ xs: 12 }}>
                  <Divider />
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    {t('2º proponente')}
                  </Typography>
                  <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mb: 0.5 }}>
                    {t('Filtro aplicado localmente após busca')}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('Nome')}
                    fullWidth
                    size="small"
                    value={fSecondCustomerName}
                    onChange={(e) => setFSecondCustomerName(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('CPF')}
                    fullWidth
                    size="small"
                    value={fSecondCustomerCpf}
                    onChange={(e) => setFSecondCustomerCpf(e.target.value)}
                    placeholder="000.000.000-00"
                  />
                </Grid>

                {/* Vendedor / Parceiro */}
                <Grid size={{ xs: 12 }}>
                  <Divider />
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    {t('Vendedor / Parceiro')}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    label={t('Nome do vendedor ou parceiro')}
                    fullWidth
                    size="small"
                    value={fPartnerName}
                    onChange={(e) => setFPartnerName(e.target.value)}
                  />
                </Grid>
              </Grid>
            </FilterSection>

            {/* Localização / Imóvel */}
            <FilterSection label={t('Localização / Imóvel')}>
              <TextField
                label={t('Cidade, UF ou empreendimento')}
                fullWidth
                size="small"
                value={fCity}
                onChange={(e) => setFCity(e.target.value)}
                helperText={t(
                  'Busca por cidade do imóvel, UF e campos personalizados exibidos na lista',
                )}
              />
            </FilterSection>

            {/* Status / SLA */}
            <FilterSection label={t('Status / SLA')}>
              <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                {t('Filtros aplicados localmente após busca — selecione um ou mais')}
              </Typography>
              <Box display="flex" flexWrap="wrap" gap={0.5} mb={2}>
                {[
                  { value: 'in_progress', label: t('Em andamento') },
                  { value: 'completed', label: t('Concluídos') },
                  { value: 'overdue', label: t('Com prazo vencido') },
                  { value: 'no_deadline', label: t('Sem prazo definido') },
                ].map((opt) => (
                  <FormControlLabel
                    key={opt.value}
                    sx={{ mr: 2 }}
                    control={
                      <Checkbox
                        size="small"
                        checked={fStatus.includes(opt.value)}
                        onChange={() =>
                          setFStatus((prev) =>
                            prev.includes(opt.value)
                              ? prev.filter((s) => s !== opt.value)
                              : [...prev, opt.value],
                          )
                        }
                      />
                    }
                    label={<Typography variant="body2">{opt.label}</Typography>}
                  />
                ))}
              </Box>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('Progresso mínimo (%)')}
                    type="number"
                    fullWidth
                    size="small"
                    value={fProgressMin}
                    onChange={(e) => setFProgressMin(e.target.value)}
                    slotProps={{ htmlInput: { min: 0, max: 100 } }}
                    placeholder="0"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={t('Progresso máximo (%)')}
                    type="number"
                    fullWidth
                    size="small"
                    value={fProgressMax}
                    onChange={(e) => setFProgressMax(e.target.value)}
                    slotProps={{ htmlInput: { min: 0, max: 100 } }}
                    placeholder="100"
                  />
                </Grid>
              </Grid>
            </FilterSection>

            {countActiveFilters > 0 && (
              <Box display="flex" justifyContent="flex-end" mt={1.5}>
                <Button
                  size="small"
                  onClick={() => {
                    setFNumber('');
                    setFSearch('');
                    setFCreatedFrom('');
                    setFCreatedTo('');
                    setFCurrentStages([]);
                    setFFromStage(null);
                    setFToStage(null);
                    setFEvoFrom('');
                    setFEvoTo('');
                    setFResponsible('');
                    setFCustomerName('');
                    setFCustomerCpf('');
                    setFSecondCustomerName('');
                    setFSecondCustomerCpf('');
                    setFPartnerName('');
                    setFCity('');
                    setFStatus([]);
                    setFProgressMin('');
                    setFProgressMax('');
                  }}
                >
                  {t('Limpar filtros')}
                </Button>
              </Box>
            )}
          </CardContent>
        </Card>

        {/* ── Tipo de relatório ───────────────────────────────────────────── */}
        <Card variant="outlined">
          <CardContent sx={{ pb: '16px !important' }}>
            <Typography variant="subtitle2" color="primary" gutterBottom>
              {t('Tipo de relatório')}
            </Typography>
            <RadioGroup
              value={reportMode}
              onChange={(e) => setReportMode(e.target.value as ReportMode)}
            >
              <FormControlLabel
                value="list"
                control={<Radio size="small" />}
                label={
                  <Box>
                    <Typography variant="body2">{t('Listagem completa')}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t('Uma linha por registro com os campos selecionados abaixo')}
                    </Typography>
                  </Box>
                }
              />
              <FormControlLabel
                value="productivity"
                control={<Radio size="small" />}
                label={
                  <Box>
                    <Typography variant="body2">{t('Produtividade geral por responsável')}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t('Total, progresso, conclusões, registros em atraso e taxa de SLA — visão consolidada por analista')}
                    </Typography>
                  </Box>
                }
              />
              <FormControlLabel
                value="productivity_monthly"
                control={<Radio size="small" />}
                label={
                  <Box>
                    <Typography variant="body2">{t('Produtividade mensal por responsável')}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t('Mesmas métricas abertas por mês — ideal para comparar evolução no tempo entre analistas')}
                    </Typography>
                  </Box>
                }
              />
              <FormControlLabel
                value="stage_summary"
                control={<Radio size="small" />}
                label={
                  <Box>
                    <Typography variant="body2">{t('Resumo por etapa')}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t('Quantidade, progresso médio e dias médios agrupados por etapa')}
                    </Typography>
                  </Box>
                }
              />
            </RadioGroup>
          </CardContent>
        </Card>

        {/* ── Gráfico (só visível no modo mensal) ─────────────────────────── */}
        {reportMode === 'productivity_monthly' && (
          <Card variant="outlined">
            <CardContent sx={{ pb: '16px !important' }}>
              <Typography variant="subtitle2" color="primary" gutterBottom>
                {t('Gráfico comparativo por analista')}
              </Typography>

              <Box display="flex" gap={2} alignItems="center" mb={2} flexWrap="wrap">
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  value={chartMetric}
                  onChange={(_, val: typeof chartMetric | null) =>
                    val && setChartMetric(val)
                  }
                >
                  <ToggleButton value="count">{t('Total criados')}</ToggleButton>
                  <ToggleButton value="completed">{t('Concluídos')}</ToggleButton>
                  <ToggleButton value="overdue">{t('Em atraso')}</ToggleButton>
                </ToggleButtonGroup>

                <Button
                  variant="outlined"
                  size="small"
                  startIcon={
                    isLoadingChart ? (
                      <CircularProgress size={16} color="inherit" />
                    ) : (
                      <EqualizerOutlined />
                    )
                  }
                  onClick={handleLoadChart}
                  disabled={isLoadingChart}
                >
                  {isLoadingChart
                    ? t('Carregando...')
                    : chartItems === null
                      ? t('Carregar gráfico')
                      : t('Atualizar gráfico')}
                </Button>
              </Box>

              {chartItems === null && !isLoadingChart && (
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  sx={{
                    height: 160,
                    border: '1px dashed',
                    borderColor: 'divider',
                    borderRadius: 2,
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    {t(
                      'Aplique os filtros desejados e clique em "Carregar gráfico"',
                    )}
                  </Typography>
                </Box>
              )}

              {chartItems !== null && chartSeries.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  {t('Nenhum dado encontrado com os filtros selecionados')}
                </Typography>
              )}

              {chartItems !== null && chartSeries.length > 0 && (
                <Box sx={{ width: '100%', overflowX: 'auto' }}>
                  <Box
                    sx={{
                      minWidth: Math.max(500, chartMonthLabels.length * 90 + 80),
                    }}
                  >
                    <BarChart
                      series={chartSeries}
                      xAxis={[
                        {
                          scaleType: 'band',
                          data: chartMonthLabels,
                          tickLabelStyle: {
                            angle: chartMonthLabels.length > 5 ? -35 : 0,
                            fontSize: 11,
                            textAnchor: chartMonthLabels.length > 5 ? 'end' : 'middle',
                          },
                        },
                      ]}
                      height={420}
                      margin={{
                        bottom: chartMonthLabels.length > 5 ? 60 : 40,
                        left: 50,
                        right: 20,
                        top: 20,
                      }}
                    />
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── Campos (só visível em modo listagem) ────────────────────────── */}
        {reportMode === 'list' && (
          <Card variant="outlined">
            <CardContent sx={{ pb: '16px !important' }}>
              <Typography variant="subtitle2" color="primary" gutterBottom>
                {t('Campos para exportar')}
              </Typography>

              {/* Campos padrão */}
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                <Typography variant="body2" color="text.secondary">
                  {t('Campos padrão')}
                </Typography>
                <Box display="flex" gap={1}>
                  <Button
                    size="small"
                    onClick={() =>
                      setSelectedStandard(STANDARD_FIELDS.map((f) => f.key))
                    }
                    disabled={selectedStandard.length === STANDARD_FIELDS.length}
                  >
                    {t('Selecionar todos')}
                  </Button>
                  <Button
                    size="small"
                    color="inherit"
                    onClick={() => setSelectedStandard([])}
                    disabled={selectedStandard.length === 0}
                  >
                    {t('Limpar')}
                  </Button>
                </Box>
              </Box>
              <Box display="flex" flexWrap="wrap">
                {STANDARD_FIELDS.map((field) => (
                  <FormControlLabel
                    key={field.key}
                    sx={{ minWidth: '170px', mr: 0 }}
                    control={
                      <Checkbox
                        size="small"
                        checked={selectedStandard.includes(field.key)}
                        onChange={() => toggleStandard(field.key)}
                      />
                    }
                    label={
                      <Typography variant="body2">{t(field.label)}</Typography>
                    }
                  />
                ))}
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Campos personalizados */}
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                <Typography variant="body2" color="text.secondary">
                  {t('Campos personalizados')}
                </Typography>
                {!isLoadingFields && dynamicFields.length > 0 && (
                  <Box display="flex" gap={1}>
                    <Button
                      size="small"
                      onClick={() =>
                        setSelectedDynamicIds(dynamicFields.map((f) => f.id))
                      }
                      disabled={selectedDynamicIds.length === dynamicFields.length}
                    >
                      {t('Selecionar todos')}
                    </Button>
                    <Button
                      size="small"
                      color="inherit"
                      onClick={() => setSelectedDynamicIds([])}
                      disabled={selectedDynamicIds.length === 0}
                    >
                      {t('Limpar')}
                    </Button>
                  </Box>
                )}
              </Box>
              {isLoadingFields && <CircularProgress size={20} />}
              {!isLoadingFields && dynamicFields.length === 0 && (
                <Typography variant="body2" color="text.disabled">
                  {t('Nenhum campo personalizado disponível para este módulo')}
                </Typography>
              )}
              {!isLoadingFields && dynamicFields.length > 0 && (
                <Box display="flex" flexWrap="wrap">
                  {dynamicFields.map((field) => (
                    <FormControlLabel
                      key={field.id}
                      sx={{ minWidth: '170px', mr: 0 }}
                      control={
                        <Checkbox
                          size="small"
                          checked={selectedDynamicIds.includes(field.id)}
                          onChange={() => toggleDynamic(field.id)}
                        />
                      }
                      label={
                        <Box
                          component="span"
                          display="flex"
                          alignItems="center"
                          gap={0.5}
                        >
                          <Typography variant="body2">{field.name}</Typography>
                          {field.type === DynamicFieldTypeEnum.Currency && (
                            <Typography variant="caption" color="text.secondary">
                              (R$)
                            </Typography>
                          )}
                        </Box>
                      }
                    />
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── Formato ────────────────────────────────────────────────────── */}
        <Card variant="outlined">
          <CardContent sx={{ pb: '16px !important' }}>
            <Typography variant="subtitle2" color="primary" gutterBottom>
              {t('Formato de exportação')}
            </Typography>
            <RadioGroup
              row
              value={format}
              onChange={(e) => setFormat(e.target.value as ExportFormat)}
            >
              <FormControlLabel
                value="pdf"
                control={<Radio size="small" />}
                label="PDF"
              />
              <FormControlLabel
                value="csv"
                control={<Radio size="small" />}
                label="CSV"
              />
              <FormControlLabel
                value="xls"
                control={<Radio size="small" />}
                label="XLSX"
              />
            </RadioGroup>
          </CardContent>
        </Card>

        {/* ── Exportar ───────────────────────────────────────────────────── */}
        <Box display="flex" justifyContent="flex-end">
          <Button
            variant="contained"
            size="large"
            startIcon={
              isExporting ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <FileDownloadOutlined />
              )
            }
            onClick={handleExport}
            disabled={isExporting}
          >
            {isExporting ? t('Gerando relatório...') : t('Exportar relatório')}
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default ReportsPage;
