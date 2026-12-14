// Fictional sample data. Names, matters and amounts are invented.

export type MatterStatus = 'Open' | 'Pending' | 'Closed';

export type Matter = {
  id: number;
  number: string;
  description: string;
  client: string;
  attorney: string;
  area: string;
  status: MatterStatus;
  opened: string;
  unbilled: number | null;
};

export const attorneys = [
  'Priya Raghunathan',
  'Daniel Mbeki',
  'Hannah Lindqvist',
  'Marc-André Gauthier',
];

export const practiceAreas = [
  'Corporate',
  'Criminal defence',
  'Employment',
  'Family law',
  'Immigration',
  'Personal injury',
  'Real estate',
  'Wills and estates',
];

export const matters: Matter[] = [
  {
    id: 142,
    number: '00142-Henderson',
    description: 'Estate administration',
    client: 'Margaret Henderson (Estate of)',
    attorney: 'Priya Raghunathan',
    area: 'Wills and estates',
    status: 'Open',
    opened: '2026-02-14',
    unbilled: 2240.5,
  },
  {
    id: 157,
    number: '00157-Okafor',
    description: 'Commercial lease review, 1820 Hamilton St',
    client: 'Okafor Dental Professional Corp.',
    attorney: 'Daniel Mbeki',
    area: 'Real estate',
    status: 'Pending',
    opened: '2026-06-03',
    unbilled: 615,
  },
  {
    id: 98,
    number: '00098-Tremblay',
    description: 'Parenting arrangement variation',
    client: 'Josée Tremblay',
    attorney: 'Priya Raghunathan',
    area: 'Family law',
    status: 'Open',
    opened: '2025-11-27',
    unbilled: null,
  },
  {
    id: 163,
    number: '00163-Prairie Seed',
    description: 'Shareholder agreement',
    client: 'Prairie Seed Co-operative Ltd.',
    attorney: 'Hannah Lindqvist',
    area: 'Corporate',
    status: 'Closed',
    opened: '2026-08-19',
    unbilled: 12980,
  },
  {
    id: 121,
    number: '00121-Nakamura',
    description: 'Wrongful dismissal claim',
    client: 'Kenji Nakamura',
    attorney: 'Marc-André Gauthier',
    area: 'Employment',
    status: 'Open',
    opened: '2026-01-08',
    unbilled: 4312.75,
  },
  {
    id: 166,
    number: '00166-Bellerose',
    description: 'Purchase of 41 Lakeshore Rd, closing 30 Jan',
    client: 'Annick and Paul Bellerose',
    attorney: 'Daniel Mbeki',
    area: 'Real estate',
    status: 'Open',
    opened: '2026-10-02',
    unbilled: 980,
  },
  {
    id: 134,
    number: '00134-Sandhu',
    description: 'Motor vehicle accident, Hwy 11',
    client: 'Gurpreet Sandhu',
    attorney: 'Hannah Lindqvist',
    area: 'Personal injury',
    status: 'Pending',
    opened: '2026-03-21',
    unbilled: 7650,
  },
  {
    id: 109,
    number: '00109-Whitford',
    description: 'Will and powers of attorney',
    client: 'Eleanor Whitford',
    attorney: 'Priya Raghunathan',
    area: 'Wills and estates',
    status: 'Closed',
    opened: '2025-12-15',
    unbilled: null,
  },
  {
    id: 152,
    number: '00152-Castillo',
    description: 'Spousal sponsorship application',
    client: 'Mariana Castillo',
    attorney: 'Marc-André Gauthier',
    area: 'Immigration',
    status: 'Open',
    opened: '2026-05-11',
    unbilled: 1475,
  },
  {
    id: 160,
    number: '00160-Northgate',
    description: 'Employment contract templates',
    client: 'Northgate Logistics Inc.',
    attorney: 'Hannah Lindqvist',
    area: 'Employment',
    status: 'Open',
    opened: '2026-07-29',
    unbilled: 3090.4,
  },
  {
    id: 127,
    number: '00127-Abernethy',
    description: 'Impaired driving charge, first appearance 9 Jan',
    client: 'Callum Abernethy',
    attorney: 'Marc-André Gauthier',
    area: 'Criminal defence',
    status: 'Pending',
    opened: '2026-02-02',
    unbilled: 860,
  },
  {
    id: 169,
    number: '00169-Fontaine',
    description: 'Separation agreement',
    client: 'Isabelle Fontaine',
    attorney: 'Priya Raghunathan',
    area: 'Family law',
    status: 'Open',
    opened: '2026-11-18',
    unbilled: 245,
  },
];

const cad = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
const day = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });

export const formatMoney = (v: unknown): string => (typeof v === 'number' ? cad.format(v) : '');
export const formatDate = (v: unknown): string =>
  typeof v === 'string' && v ? day.format(new Date(`${v}T00:00:00`)) : '';
