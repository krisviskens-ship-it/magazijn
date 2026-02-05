
export type CategoryType = string;

export interface Product {
  id: string;
  name: string;
  category: CategoryType;
  subcategory: string;
  description: string;
  image: string;
  unit: string;
  productCode?: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface OrderInfo {
  requesterName: string;
  station: string;
  neededByDate: string;
  projectNumber: string;
  scrapingDescription: string;
}

export interface DisplaySettings {
  imageHeight: number;
  gridCols: number;
  objectFit: 'cover' | 'contain';
}

export interface AppState {
  cart: CartItem[];
  activeCategory: CategoryType;
  activeSubcategory: string | null;
  isCartOpen: boolean;
  searchQuery: string;
  orderInfo: OrderInfo;
  stations: string[];
  displaySettings: DisplaySettings;
}
