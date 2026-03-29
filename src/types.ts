export interface Product {
  id: string;
  title: string;
  price: number;
  unit: string;
  detail: string;
  image: string;
  status: "In Stock" | "Sold Out";
  category: string;
  stock: number;
}

export interface CartItem extends Product {
  quantity: number;
}
