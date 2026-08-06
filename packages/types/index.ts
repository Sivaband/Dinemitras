export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  RESTAURANT_ADMIN = 'restaurant_admin',
  MANAGER = 'manager',
  CASHIER = 'cashier',
  KITCHEN = 'kitchen',
  WAITER = 'waiter',
  CUSTOMER = 'customer',
}

export enum RestaurantStatus {
  APPROVED = 'approved',
  PENDING = 'pending',
  SUSPENDED = 'suspended',
}

export enum SubscriptionPlan {
  FREE = 'Free',
  GROWTH = 'Growth',
  PRO = 'Pro',
}

export interface Restaurant {
  id: string;
  name: string;
  description: string;
  logo: string;
  banner: string;
  status: RestaurantStatus;
  plan: SubscriptionPlan;
  rating: number;
  cuisine: string;
  primaryColor: string;
  accentColor: string;
  currency: string;
  gstPercent: number;
  serviceChargePercent: number;
  phone: string;
  email?: string;
  address?: string;
  businessHours?: string;
  receiptHeader?: string;
  receiptFooter?: string;
  autoPrint?: boolean;
  printerType?: 'thermal_58mm' | 'thermal_80mm' | 'usb' | 'bluetooth' | 'network';
  receiptWidth?: '58mm' | '80mm';
  logoUrl?: string;
  gstin?: string;
  fssai?: string;
  waiterCanAddItems?: boolean;
}

export interface Branch {
  id: string;
  restaurantId: string;
  name: string;
  address: string;
  phone: string;
  isActive: boolean;
  isDefault?: boolean;
}

export enum TableStatus {
  AVAILABLE = 'available',
  OCCUPIED = 'occupied',
  BILL_REQUESTED = 'bill_requested',
  CLEANING = 'cleaning',
  RESERVED = 'reserved',
}

export interface RestaurantTable {
  id: string;
  branchId: string;
  restaurantId: string;
  tableNumber: string;
  seatingCapacity: number;
  status: TableStatus;
  qrUrl: string;
  isActive?: boolean;
}

export interface TableSession {
  id: string;
  sessionToken?: string;
  tableId: string;
  restaurantId: string;
  branchId: string;
  customerName: string;
  customerPhone?: string;
  joinedAt: string;
  startedAt?: string;
  endedAt?: string;
  isActive: boolean;
  paymentStatus?: 'pending' | 'completed' | 'refunded';
  status?: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  totalBill: number;
}

export interface MenuCategory {
  id: string;
  restaurantId: string;
  name: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuVariant {
  id: string;
  name: string;
  price: number;
}

export interface MenuAddon {
  id: string;
  name: string;
  price: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  restaurantId: string;
  name: string;
  description: string;
  image: string;
  price: number;
  isVeg: boolean;
  isPopular: boolean;
  isSpecial: boolean;
  isAvailable: boolean;
  prepTimeMinutes: number;
  variants: MenuVariant[];
  addons: MenuAddon[];
  isSpicy?: boolean;
  isSweet?: boolean;
}

export enum OrderStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  PREPARING = 'preparing',
  READY = 'ready',
  SERVED = 'served',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export interface OrderItem {
  id: string;
  itemId: string;
  name: string;
  quantity: number;
  price: number;
  selectedVariant?: MenuVariant;
  selectedAddons: MenuAddon[];
  specialInstructions?: string;
  addedBy?: string;
  addedByRole?: UserRole;
  addedTime?: string;
  source?: string;
}

export interface Order {
  id: string;
  sessionId: string;
  sessionToken?: string;
  restaurantId: string;
  branchId: string;
  tableId: string;
  tableNumber: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  gstAmount: number;
  serviceChargeAmount: number;
  discountAmount: number;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  addedBy?: string;
  addedByRole?: UserRole;
  source?: string;
}

export enum ServiceRequestType {
  CALL_WAITER = 'call_waiter',
  REQUEST_WATER = 'request_water',
  REQUEST_TISSUE = 'request_tissue',
  REQUEST_BILL = 'request_bill',
}

export interface WaiterRequest {
  id: string;
  sessionId: string;
  restaurantId: string;
  branchId: string;
  tableId: string;
  tableNumber: string;
  type: ServiceRequestType;
  status: 'pending' | 'resolved';
  createdAt: string;
}

export enum PaymentMethod {
  CASH = 'cash',
  UPI = 'upi',
  CARD = 'card',
}

export interface Payment {
  id: string;
  orderIds: string[];
  sessionId: string;
  restaurantId: string;
  amount: number;
  method: PaymentMethod;
  status: 'pending' | 'completed' | 'refunded';
  invoiceNumber: string;
  createdAt: string;
}

export interface Feedback {
  id: string;
  restaurantId: string;
  sessionId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Coupon {
  id: string;
  restaurantId: string;
  code: string;
  discountPercent?: number;
  discountFlat?: number;
  minOrderAmount: number;
  maxDiscount?: number;
  expiryDate: string;
}

export interface Banner {
  id: string;
  restaurantId: string;
  title: string;
  subtitle: string;
  image: string;
  type: 'promo' | 'special' | 'event';
  isActive: boolean;
}
