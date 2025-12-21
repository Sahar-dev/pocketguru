import { Category } from '@/models/finance';

export const CORE_CATEGORIES: Category[] = [
  { id: 'housing', name: 'Housing', color: '#7f5af0', icon: 'home', allocationType: 'needs', defaultLimit: 1200 },
  { id: 'food', name: 'Food', color: '#2cb67d', icon: 'shopping-cart', allocationType: 'needs', defaultLimit: 600 },
  { id: 'transport', name: 'Transport', color: '#3da9fc', icon: 'navigation', allocationType: 'needs', defaultLimit: 350 },
  { id: 'lifestyle', name: 'Lifestyle', color: '#ff8e3c', icon: 'sun', allocationType: 'wants', defaultLimit: 400 },
  { id: 'travel', name: 'Travel', color: '#ef5d60', icon: 'globe', allocationType: 'wants', defaultLimit: 300 },
  { id: 'savings', name: 'Savings', color: '#94a1b2', icon: 'shield', allocationType: 'savings', defaultLimit: 500 }
];
