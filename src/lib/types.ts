
export type Activity = {
  id: string;
  uid: string; // User ID of the creator
  date: Date;
  title: string;
  description?: string;
  location: string;
  peopleInvolved: string;
  photoUrls?: string[];
  motivatorName: string;
  createdAt: Date;
};

export type Goal = {
  id: string;
  kordinator: string;
  tugas: string; // "Tugas" (Task)
  namaKegiatan: string; // "Nama Kegiatan" (Activity Name)
  deadline: Date;
  isRead: boolean;
};

export type Kpi = {
  totalPeople: number;
  totalActivities: number;
  totalMotivators: number;
  totalAllActivities: number;
  totalWeighings: number;
  totalPoints: number;
};

export type WastePrice = {
  id: string;
  code: string;
  name: string;
  category: string;
  priceBSI: number;
  priceBSU: number;
  priceNasabah: number;
};

export type WeighingItem = {
    wasteId: string;
    weight: number;
};

export type Weighing = {
  id: string;
  uid: string; // User ID of the creator
  date: Date;
  bsuName: string;
  items: WeighingItem[];
  customerCount: number;
  motivatorName: string;
  photoUrls?: string[];
}

export type GoalProgress = Goal & {
  current: number;
  progress: number;
};

export type ChartData = {
  month: string;
  OrangTerlibat: number;
};

export type User = {
    id: string; // This will be the Firebase Auth UID
    uid: string; // Explicitly keep uid for consistency
    username: string;
    email: string;
    role: 'admin' | 'motivator' | 'manager';
    approved: boolean;
    fullName?: string;
    ktp?: string;
    phoneNumber?: string;
    photoUrl?: string;
};

export type ManagementUser = {
  id: string;
  name: string;
  position: 'bsi' | 'bsu' | 'nasabah';
  bsuName?: string;
  phone: string;
  address: string;
  motivatorUid: string; // To link a customer to a motivator
};

export type MotivatorRank = {
  name: string;
  activityCount: number;
  points: number;
};
