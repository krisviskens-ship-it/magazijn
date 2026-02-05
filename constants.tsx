
import { Product, CategoryType } from './types';

export const CATEGORIES: Record<CategoryType, string[]> = {
  'Dichtingen': ['ASA 150', 'ASA 400', 'ASA 600'],
  'Bouten': ['ASA 150', 'ASA 400', 'ASA 600', 'Isolatievoegen'],
  'Klein Materiaal': ['Smeermiddelen', 'Tape & Afdichting', 'Schoonmaak', 'Gereedschap']
};

export const INITIAL_PRODUCTS: Product[] = [
  // Dichtingen
  { id: 'd1', name: 'Spiral Wound Gasket 2" ASA 150', category: 'Dichtingen', subcategory: 'ASA 150', description: 'RVS 316L met Grafiet vulling', image: 'https://picsum.photos/seed/d1/400/300', unit: 'stuks' },
  { id: 'd2', name: 'Spiral Wound Gasket 4" ASA 150', category: 'Dichtingen', subcategory: 'ASA 150', description: 'RVS 316L met Grafiet vulling', image: 'https://picsum.photos/seed/d2/400/300', unit: 'stuks' },
  { id: 'd3', name: 'Ring Joint Gasket R24 ASA 600', category: 'Dichtingen', subcategory: 'ASA 600', description: 'Soft Iron Ring Joint', image: 'https://picsum.photos/seed/d3/400/300', unit: 'stuks' },
  { id: 'd4', name: 'Flat Gasket 6" ASA 400', category: 'Dichtingen', subcategory: 'ASA 400', description: 'Vezelversterkt rubber', image: 'https://picsum.photos/seed/d4/400/300', unit: 'stuks' },
  
  // Bouten
  { id: 'b1', name: 'Stud Bolt 5/8" x 3.1/2" ASA 150', category: 'Bouten', subcategory: 'ASA 150', description: 'ASTM A193 Grade B7', image: 'https://picsum.photos/seed/b1/400/300', unit: 'sets (bout+2 moeren)' },
  { id: 'b2', name: 'Stud Bolt 3/4" x 4.1/4" ASA 400', category: 'Bouten', subcategory: 'ASA 400', description: 'ASTM A193 Grade B7', image: 'https://picsum.photos/seed/b2/400/300', unit: 'sets (bout+2 moeren)' },
  { id: 'b3', name: 'Isolatie Set Kit 2" DN50', category: 'Bouten', subcategory: 'Isolatievoegen', description: 'Flens isolatie kit Type E', image: 'https://picsum.photos/seed/b3/400/300', unit: 'kit' },
  
  // Klein materiaal
  { id: 'k1', name: 'Molykote 1000 Pasta', category: 'Klein Materiaal', subcategory: 'Smeermiddelen', description: 'Anti-seize pasta voor boutverbindingen 1kg', image: 'https://picsum.photos/seed/k1/400/300', unit: 'pot' },
  { id: 'k2', name: 'PTFE Tape (Gastec)', category: 'Klein Materiaal', subcategory: 'Tape & Afdichting', description: 'Hoge kwaliteit schroefdraad afdichting', image: 'https://picsum.photos/seed/k2/400/300', unit: 'rol' },
  { id: 'k3', name: 'Remmenreiniger Spuitbus', category: 'Klein Materiaal', subcategory: 'Schoonmaak', description: 'Krachtige ontvetter 500ml', image: 'https://picsum.photos/seed/k3/400/300', unit: 'bus' },
  { id: 'k4', name: 'Staalkwast RVS', category: 'Klein Materiaal', subcategory: 'Gereedschap', description: 'Voor het reinigen van flensvlakken', image: 'https://picsum.photos/seed/k4/400/300', unit: 'stuk' },
];
