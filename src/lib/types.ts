export type Activity = {
  id: string;
  date: Date;
  title: string;
  description?: string;
  location: string;
  peopleInvolved: string; // Changed from number to string to store names
  treesPlanted: number;
  photoUrl?: string;
  motivatorName: string;
  createdAt: Date;
  goalId?: string;
};

export type Goal = {
  id: string;
  kordinator: string;
  tugas: string; // "Tugas" (Task)
  namaKegiatan: string; // "Nama Kegiatan" (Activity Name)
  deadline: Date;
};

export type Kpi = {
  totalTrees: number;
  totalPeople: number;
  totalActivities: number;
  awarenessEvents: number;
  totalWaste: number;
};

export type WastePrice = {
  id: string;
  code: string;
  name: string;
  price: number;
};

export type GoalProgress = Goal & {
  current: number;
  progress: number;
};

export type ChartData = {
  month: string;
  PohonDitanam: number;
  OrangTerlibat: number;
};
