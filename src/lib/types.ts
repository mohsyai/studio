
export type Activity = {
  id: string;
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
};

export type Kpi = {
  totalPeople: number;
  totalActivities: number;
  totalMotivators: number;
  totalAllActivities: number;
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

export type Weighing = {
  id: string;
  date: Date;
  bsuName: string;
  wasteId: string; // Corresponds to WastePrice id
  weight: number; // in kg
  customerCount: number;
  motivatorName: string;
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
    id: string;
    username: string;
    password?: string; // Should be hashed in a real app
    role: 'admin' | 'motivator';
    approved: boolean;
    fullName?: string;
    ktp?: string;
    phoneNumber?: string;
    photoUrl?: string;
};

    