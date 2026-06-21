import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '../../data');
const dataFile = path.join(dataDir, 'data.json');

let data: any = null;

function initDataStructure() {
  return {
    users: [],
    influencers: [],
    cooperations: [],
    contractRules: [],
    contentRecords: [],
    performanceDailies: [],
    transactionOrders: [],
    commissionApprovals: [],
    notifications: [],
    influencerScores: [],
    stores: [],
    projects: [],
  };
}

export function initDatabase() {
  if (data) return;

  try {
    if (fs.existsSync(dataFile)) {
      const fileContent = fs.readFileSync(dataFile, 'utf-8');
      data = JSON.parse(fileContent);
    } else {
      data = initDataStructure();
      saveDatabase();
    }
  } catch (e) {
    console.log('Init database error, using empty data');
    data = initDataStructure();
  }
}

export function saveDatabase() {
  if (!data) return;
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2), 'utf-8');
}

export function now(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return uuidv4();
}

export function getAll(collection: string): any[] {
  if (!data) initDatabase();
  return data[collection] || [];
}

export function getById(collection: string, id: string): any | undefined {
  const items = getAll(collection);
  return items.find(item => item.id === id);
}

export function create(collection: string, item: any): any {
  if (!data) initDatabase();
  if (!data[collection]) data[collection] = [];
  const newItem = {
    id: item.id || newId(),
    ...item,
    createdAt: item.createdAt || now(),
    updatedAt: item.updatedAt || now(),
  };
  data[collection].push(newItem);
  saveDatabase();
  return newItem;
}

export function update(collection: string, id: string, updates: any): any | null {
  if (!data) initDatabase();
  const items = data[collection] || [];
  const index = items.findIndex((item: any) => item.id === id);
  if (index !== -1) {
    items[index] = { ...items[index], ...updates, updatedAt: now() };
    saveDatabase();
    return items[index];
  }
  return null;
}

export function remove(collection: string, id: string): boolean {
  if (!data) initDatabase();
  const items = data[collection] || [];
  const index = items.findIndex((item: any) => item.id === id);
  if (index !== -1) {
    items.splice(index, 1);
    saveDatabase();
    return true;
  }
  return false;
}

export function query(
  collection: string,
  filters: Record<string, any> = {},
  options: {
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    page?: number;
    pageSize?: number;
  } = {}
): { list: any[]; total: number } {
  let items = getAll(collection);
  
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === '') continue;
    
    if (key.endsWith('_like')) {
      const field = key.replace('_like', '');
      const searchValue = String(value).toLowerCase();
      items = items.filter(item => 
        String(item[field] || '').toLowerCase().includes(searchValue)
      );
    } else if (key.endsWith('_gt')) {
      const field = key.replace('_gt', '');
      items = items.filter(item => item[field] > value);
    } else if (key.endsWith('_lt')) {
      const field = key.replace('_lt', '');
      items = items.filter(item => item[field] < value);
    } else if (key.endsWith('_gte')) {
      const field = key.replace('_gte', '');
      items = items.filter(item => item[field] >= value);
    } else if (key.endsWith('_lte')) {
      const field = key.replace('_lte', '');
      items = items.filter(item => item[field] <= value);
    } else if (key.endsWith('_in')) {
      const field = key.replace('_in', '');
      const values = Array.isArray(value) ? value : [value];
      items = items.filter(item => values.includes(item[field]));
    } else if (key.endsWith('_or')) {
      const fields = key.replace('_or', '').split('__');
      const searchValue = String(value).toLowerCase();
      items = items.filter(item => 
        fields.some(field => String(item[field] || '').toLowerCase().includes(searchValue))
      );
    } else {
      items = items.filter(item => item[key] === value);
    }
  }
  
  if (options.sortBy) {
    const sortOrder = options.sortOrder || 'desc';
    items = [...items].sort((a, b) => {
      const aVal = a[options.sortBy!];
      const bVal = b[options.sortBy!];
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }
  
  const total = items.length;
  
  if (options.page && options.pageSize) {
    const start = (options.page - 1) * options.pageSize;
    items = items.slice(start, start + options.pageSize);
  }
  
  return { list: items, total };
}

export function count(collection: string, filters: Record<string, any> = {}): number {
  const { total } = query(collection, filters);
  return total;
}

export function sum(collection: string, field: string, filters: Record<string, any> = {}): number {
  const { list } = query(collection, filters);
  return list.reduce((acc, item) => acc + (item[field] || 0), 0);
}

export const db = {
  prepare: (sql: string) => {
    return {
      all: (...params: any[]) => {
        console.warn('SQL prepare not fully implemented, using collection API instead');
        return [];
      },
      get: (...params: any[]) => {
        console.warn('SQL prepare not fully implemented, using collection API instead');
        return undefined;
      },
      run: (...params: any[]) => {
        console.warn('SQL prepare not fully implemented, using collection API instead');
        return { changes: 0, lastInsertRowid: 0 };
      },
    };
  },
  exec: (sql: string) => {
    console.warn('SQL exec not fully implemented');
  },
  pragma: (statement: string) => null,
};
